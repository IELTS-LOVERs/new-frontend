export function buildPreservedQueryUrl(
  targetPathname: string,
  searchParams: Record<string, string | string[] | undefined>,
  forcedParams: Record<string, string> = {}
): string {
  const sp = new URLSearchParams()
  for (const [key, val] of Object.entries(searchParams)) {
    if (Array.isArray(val)) {
      for (const v of val) {
        if (typeof v === "string" && v.length > 0) {
          sp.append(key, v)
        }
      }
    } else if (typeof val === "string" && val.length > 0) {
      sp.set(key, val)
    }
  }
  for (const [key, val] of Object.entries(forcedParams)) {
    if (!sp.has(key)) {
      sp.set(key, val)
    }
  }
  const qs = sp.toString()
  return qs ? `${targetPathname}?${qs}` : targetPathname
}
