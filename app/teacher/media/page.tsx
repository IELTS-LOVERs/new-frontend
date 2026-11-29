import { redirect } from "next/navigation"
import { buildPreservedQueryUrl } from "@/lib/redirect-utils"

export default async function TeacherMediaRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const resolved = await searchParams
  redirect(
    buildPreservedQueryUrl("/teacher/materials/bank", resolved, {
      tab: "media",
    })
  )
}
