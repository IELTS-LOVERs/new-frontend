import { redirect } from "next/navigation"
import { buildPreservedQueryUrl } from "@/lib/redirect-utils"

export default async function TeacherCollectionsRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const resolved = await searchParams
  redirect(
    buildPreservedQueryUrl("/teacher/materials/exams", resolved, {
      tab: "collections",
    })
  )
}
