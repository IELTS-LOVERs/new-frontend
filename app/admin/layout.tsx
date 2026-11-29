import { WorkspaceShell } from "@/components/layout/workspace-header"
import { AuthGate } from "@/components/providers/auth-gate"

export const dynamic = "force-dynamic"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGate allowedRoles={["admin"]}>
      <WorkspaceShell role="admin">{children}</WorkspaceShell>
    </AuthGate>
  )
}
