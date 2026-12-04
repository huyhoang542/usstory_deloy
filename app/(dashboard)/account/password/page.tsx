import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import AdminShell from "@/components/admin/layout/AdminShell";
import { requireRole } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import PasswordChangeForm from "./PasswordChangeForm";

export default async function ChangePasswordPage() {
  const session = await requireRole("admin", "customer");
  const isAdmin = session.user.role === "admin";
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { googleId: true, passwordHash: true } });
  if (!user) redirect("/login");

  const content = (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <Link href={isAdmin ? "/admin/settings" : "/customer"} className="text-sm font-medium text-pink-700 hover:underline">
        ← {isAdmin ? "Quay lại cài đặt admin" : "Quay lại tài khoản"}
      </Link>
      <section className="mt-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-6">
          <p className="text-sm font-semibold text-pink-600">Bảo mật tài khoản</p>
          <h1 className="mt-1 text-2xl font-bold text-stone-900">Đổi mật khẩu</h1>
          <p className="mt-2 text-sm text-stone-600">Dùng mật khẩu hiện tại để xác nhận. Mật khẩu mới có hiệu lực cho lần đăng nhập tiếp theo.</p>
        </div>
        {user.googleId
          ? <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Tài khoản này đăng nhập bằng Google nên không có mật khẩu riêng để đổi.</p>
          : !user.passwordHash
            ? <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Tài khoản chưa có mật khẩu. <Link href="/forgot-password" className="font-semibold underline">Yêu cầu đặt lại mật khẩu</Link> để tạo mật khẩu đăng nhập.</p>
            : <PasswordChangeForm cancelHref={isAdmin ? "/admin/settings" : "/customer"} />}
      </section>
    </div>
  );

  if (isAdmin) return <AdminShell>{content}</AdminShell>;
  return <main className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-white text-stone-900"><SiteHeader />{content}</main>;
}
