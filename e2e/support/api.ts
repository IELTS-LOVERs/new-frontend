import { expect, type APIRequestContext } from "@playwright/test"
import { API_ORIGIN } from "../helpers"

/** Base URL của Next.js app (khớp playwright.config.ts). */
export const BASE_URL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000"

export interface ApiUser {
  id: string
  email: string
  fullName: string
  role: string
  targetBand?: number | null
}

export interface ApiSession {
  token: string
  user: ApiUser
}

async function readEnvelope(
  res: Awaited<ReturnType<APIRequestContext["fetch"]>>,
  label: string
): Promise<Record<string, unknown> | null> {
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null
  expect(
    res.ok(),
    `${label} thất bại → HTTP ${res.status()} ${body ? JSON.stringify(body) : ""}`
  ).toBeTruthy()
  return body
}

/** Gọi API backend trực tiếp bằng APIRequestContext (Node-side, không qua CORS). */
export async function apiRequest<T = unknown>(
  api: APIRequestContext,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  token?: string,
  data?: unknown
): Promise<T> {
  const res = await api.fetch(`${API_ORIGIN}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(data !== undefined ? { data } : {}),
  })
  const body = await readEnvelope(res, `${method} ${path}`)
  return body?.data as T
}

export const apiGet = <T = unknown>(api: APIRequestContext, path: string, token?: string): Promise<T> =>
  apiRequest<T>(api, "GET", path, token)
export const apiPost = <T = unknown>(api: APIRequestContext, path: string, token: string | undefined, data?: unknown): Promise<T> =>
  apiRequest<T>(api, "POST", path, token, data)
export const apiPatch = <T = unknown>(api: APIRequestContext, path: string, token: string | undefined, data?: unknown): Promise<T> =>
  apiRequest<T>(api, "PATCH", path, token, data)
export const apiPut = <T = unknown>(api: APIRequestContext, path: string, token: string | undefined, data?: unknown): Promise<T> =>
  apiRequest<T>(api, "PUT", path, token, data)
export const apiDelete = <T = unknown>(api: APIRequestContext, path: string, token?: string): Promise<T> =>
  apiRequest<T>(api, "DELETE", path, token)

export async function loginViaApi(
  api: APIRequestContext,
  email: string,
  password: string
): Promise<ApiSession> {
  const res = await api.post(`${API_ORIGIN}/api/auth/login`, { data: { email, password } })
  const body = await readEnvelope(res, `login ${email}`)
  const data = body?.data as { accessToken: string; user: ApiUser }
  return { token: data.accessToken, user: data.user }
}

const SEEDED_TEACHER = {
  email: process.env.E2E_TEACHER_EMAIL ?? "teacher@ielts.com",
  password: process.env.E2E_TEACHER_PASSWORD ?? "Teacher@123",
} as const

let cachedTeacherToken: string | null = null

async function getTeacherToken(api: APIRequestContext): Promise<string> {
  if (cachedTeacherToken) return cachedTeacherToken
  const session = await loginViaApi(api, SEEDED_TEACHER.email, SEEDED_TEACHER.password)
  cachedTeacherToken = session.token
  return session.token
}

export async function registerStudentViaApi(
  api: APIRequestContext,
  email: string,
  password: string,
  fullName: string,
  options?: { tier?: "free" | "premium" }
): Promise<ApiSession> {
  const tier = options?.tier ?? "free"
  const res = await api.post(`${API_ORIGIN}/api/auth/register`, {
    data: { email, password, fullName },
  })
  const body = await readEnvelope(res, `register ${email}`)
  const data = body?.data as {
    accessToken?: string
    pendingApproval?: boolean
    user: ApiUser
  }
  if (data.accessToken) {
    if (tier === "premium") {
      const teacherToken = await getTeacherToken(api)
      await apiPatch(api, `/api/users/${data.user.id}/tier`, teacherToken, {
        accountTier: "premium",
      })
      return loginViaApi(api, email, password)
    }
    return { token: data.accessToken, user: data.user }
  }
  const teacherToken = await getTeacherToken(api)
  await apiPost(api, `/api/users/${data.user.id}/approve`, teacherToken, {
    accountTier: tier,
  })
  return loginViaApi(api, email, password)
}

/** Tạo WAV PCM im lặng hợp lệ (header RIFF/WAVE chuẩn magic bytes) để test audio SeaweedFS. */
export function buildSilentWavBuffer(durationMs = 200): Buffer {
  const sampleRate = 8000
  const numSamples = Math.max(80, Math.floor((sampleRate * durationMs) / 1000))
  const dataSize = numSamples * 2
  const buf = Buffer.alloc(44 + dataSize)
  buf.write("RIFF", 0, "ascii")
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write("WAVE", 8, "ascii")
  buf.write("fmt ", 12, "ascii")
  buf.writeUInt32LE(16, 16) // PCM fmt chunk size
  buf.writeUInt16LE(1, 20) // PCM format
  buf.writeUInt16LE(1, 22) // mono
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28) // byte rate
  buf.writeUInt16LE(2, 32) // block align
  buf.writeUInt16LE(16, 34) // bits per sample
  buf.write("data", 36, "ascii")
  buf.writeUInt32LE(dataSize, 40)
  return buf
}

/** Upload tệp WAV im lặng lên SeaweedFS (presign → PUT → confirm) và trả về mediaId. */
export async function uploadSilentWavMedia(
  api: APIRequestContext,
  token: string,
  filename = `e2e-audio-${Date.now()}.wav`
): Promise<string> {
  const wavBytes = buildSilentWavBuffer(400)
  const presign = await apiPost<{ mediaId: string; uploadUrl: string }>(
    api,
    "/api/media/presign",
    token,
    {
      filename,
      mimeType: "audio/wav",
      type: "audio",
      size: wavBytes.length,
    }
  )
  const putRes = await api.put(presign.uploadUrl, {
    headers: { "Content-Type": "audio/wav" },
    data: wavBytes,
  })
  expect(putRes.ok(), `PUT audio presigned URL thất bại: HTTP ${putRes.status()}`).toBeTruthy()
  await apiPost(api, `/api/media/${presign.mediaId}/confirm`, token)
  return presign.mediaId
}
