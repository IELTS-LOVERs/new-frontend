import { redirect } from "next/navigation"
import { buildPreservedQueryUrl } from "@/lib/redirect-utils"

export default async function TeacherCollectionIdRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ collectionId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ collectionId }, resolved] = await Promise.all([params, searchParams])
  redirect(
    buildPreservedQueryUrl("/teacher/materials/exams", resolved, {
      tab: "collections",
      ...(collectionId ? { c: collectionId } : {}),
    })
  )
}
