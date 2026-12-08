import { apiClient } from "./client"
import {
  refreshAccessTokenSingleFlight,
  type RefreshAccessTokenResult,
} from "./refresh"
import { useAuthStore } from "@/stores/auth.store"
import type { User } from "./types"

export type { RefreshAccessTokenResult }

export interface LoginResponse {
  user: User
  accessToken: string
  /** True when this login kicked another device's session (single-device roles). */
  sessionReplaced?: boolean
}

export interface RegisterPayload {
  email: string
  password: string
  fullName: string
  phone?: string
  targetBand?: number
  classCode?: string
}

export interface RegisterResponse {
  user: User
  pendingApproval?: boolean
  accessToken?: string
  message?: string
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

export interface GoogleLoginPayload {
  idToken: string
  pendingClassCode?: string
}

export interface GoogleLoginResponse {
  user: User
  pendingApproval?: boolean
  accessToken?: string
  sessionReplaced?: boolean
  message?: string
}

export async function loginApi(email: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuth: true,
  })
  return data
}

export async function registerApi(payload: RegisterPayload): Promise<RegisterResponse> {
  const { data } = await apiClient<RegisterResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
  })
  return data
}

export async function googleLoginApi(
  payload: GoogleLoginPayload
): Promise<GoogleLoginResponse> {
  const { data } = await apiClient<GoogleLoginResponse>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
  })
  return data
}

export async function logoutApi(): Promise<void> {
  try {
    await apiClient("/api/auth/logout", { method: "POST", skipAuth: true })
  } catch {
    // Cookie có thể đã hết hạn — vẫn coi như đăng xuất ở client
  }
}

export function refreshAccessTokenApi(): Promise<RefreshAccessTokenResult> {
  return refreshAccessTokenSingleFlight()
}

export async function changePasswordApi(payload: ChangePasswordPayload): Promise<string> {
  const { data } = await apiClient<{ message: string }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data.message
}

export async function getMeApi(): Promise<User> {
  const { data } = await apiClient<User>("/api/users/me")
  return data
}

export async function updateMeApi(
  payload: Partial<Pick<User, "fullName" | "phone" | "targetBand" | "avatarMediaId" | "examDate">>
): Promise<User> {
  const { data } = await apiClient<User>("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}

export function applyAuthToStore(user: User, accessToken: string) {
  useAuthStore.getState().setAuth(user, accessToken)
}
