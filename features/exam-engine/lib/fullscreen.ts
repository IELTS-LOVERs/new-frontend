"use client"

/**
 * Safe browser Fullscreen wrappers that never throw or silently swallow errors,
 * logging warnings with context when the Fullscreen API rejects.
 */

export async function requestFullscreenSafe(
  context = "exam"
): Promise<boolean> {
  if (typeof document === "undefined") return false
  const request = document.documentElement?.requestFullscreen
  if (typeof request !== "function") return false
  try {
    await request.call(document.documentElement)
    return true
  } catch (err) {
    console.warn(`[${context}] requestFullscreen failed:`, err)
    return false
  }
}

export async function exitFullscreenSafe(context = "exam"): Promise<boolean> {
  if (typeof document === "undefined" || !document.fullscreenElement) {
    return false
  }
  const exit = document.exitFullscreen
  if (typeof exit !== "function") return false
  try {
    await exit.call(document)
    return true
  } catch (err) {
    console.warn(`[${context}] exitFullscreen failed:`, err)
    return false
  }
}
