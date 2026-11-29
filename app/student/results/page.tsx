import { redirect } from "next/navigation"
import { buildPreservedQueryUrl } from "@/app/student/_lib/preserved-redirect"

export default async function StudentResultsRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const resolvedSearchParams = await searchParams
  redirect(
    buildPreservedQueryUrl("/student/progress", resolvedSearchParams, {
      tab: "history",
    })
  )
}
