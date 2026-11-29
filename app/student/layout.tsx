import { WorkspaceShell } from "@/components/layout/workspace-header"
import { AuthGate } from "@/components/providers/auth-gate"

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGate allowedRoles={["student"]}>
      <WorkspaceShell role="student">{children}</WorkspaceShell>
    </AuthGate>
  )
}
