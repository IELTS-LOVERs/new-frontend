import Link from "next/link"
import { IconChevronLeft, IconInfoCircle } from "@tabler/icons-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"

export default function ForgotPasswordPage() {
  return (
    <Card className="p-5 sm:p-6">
      <CardHeader className="items-center text-center mb-4">
        <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
          Quên mật khẩu?
        </h1>
        <CardDescription className="text-xs">
          Hướng dẫn cấp lại mật khẩu tài khoản
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 text-xs leading-relaxed text-muted-foreground">
        <Alert className="border-[var(--info-border)] bg-[var(--info-bg)] text-foreground">
          <IconInfoCircle className="text-[var(--info)]" aria-hidden />
          <AlertDescription className="text-xs leading-relaxed text-foreground">
            Nhằm đảm bảo an toàn và bảo mật cho tài khoản học viên, hệ thống hiện tại chưa hỗ trợ gửi mã đặt lại mật khẩu tự động qua email.
          </AlertDescription>
        </Alert>

        <p>
          Vui lòng liên hệ trực tiếp với <strong className="text-foreground">Giáo viên phụ trách</strong> hoặc{" "}
          <strong className="text-foreground">Quản trị viên</strong> của trung tâm để được hỗ trợ đặt lại mật khẩu mới.
        </p>
      </CardContent>

      <CardFooter className="justify-center">
        <Button variant="outline" size="sm" asChild>
          <Link href="/login">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại trang Đăng nhập</span>
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
