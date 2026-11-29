import { TeacherShell } from "@/components/layout/teacher-shell"
import { AuthGate } from "@/components/providers/auth-gate"

export const dynamic = "force-dynamic"

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGate allowedRoles={["teacher", "admin"]}>
      <TeacherShell>{children}</TeacherShell>
    </AuthGate>
  )
}
