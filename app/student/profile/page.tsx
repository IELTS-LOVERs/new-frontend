"use client"

import * as React from "react"
import { IconUser } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useMeQuery } from "@/hooks/use-auth"
import { useClassesQuery } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import { useAuthStore } from "@/stores/auth.store"
import { ProfileClassesCard } from "./_components/profile-classes-card"
import { ProfileIdentityForm } from "./_components/profile-identity-form"
import { ProfilePasswordForm } from "./_components/profile-password-form"

export default function StudentProfilePage() {
  const { user: storeUser, setUser } = useAuthStore()
  const meQuery = useMeQuery(true)
  const classesQuery = useClassesQuery()

  React.useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data)
    }
  }, [meQuery.data, setUser])

  const user = meQuery.data ?? storeUser ?? null
  const isLoadingUser = !user && meQuery.isLoading

  const header = (
    <WorkspaceHeader
      breadcrumbs={[
        { label: "Tổng quan", href: "/student" },
        { label: "Hồ sơ của tôi" },
      ]}
      title="Hồ sơ của tôi"
      description="Quản lý thông tin cá nhân, lớp học và bảo mật tài khoản."
    />
  )

  if (isLoadingUser) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        {header}
        <Skeleton className="h-72 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        {header}
        <EmptyState
          icon={IconUser}
          title="Không tải được hồ sơ"
          description={formatApiError(
            meQuery.error,
            "Không tải được thông tin người dùng."
          )}
          action={
            <Button
              variant="default"
              size="sm"
              onClick={() => void meQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  const profileKey = `${user.id}:${user.updatedAt ?? ""}:${user.targetBand ?? ""}:${user.phone ?? ""}:${user.examDate ?? ""}`

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      {header}
      <ProfileIdentityForm key={profileKey} user={user} />
      <ProfileClassesCard
        classes={classesQuery.data ?? []}
        isLoading={classesQuery.isLoading}
        isError={classesQuery.isError}
        errorMessage={formatApiError(
          classesQuery.error,
          "Không tải được danh sách lớp."
        )}
        onRetry={() => void classesQuery.refetch()}
      />
      <ProfilePasswordForm />
    </div>
  )
}
