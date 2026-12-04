import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { updateAccountPassword } from "@/lib/password-update";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return NextResponse.json({ message: "Không có quyền truy cập." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as { currentPassword?: unknown; newPassword?: unknown } | null;
  if (typeof body?.currentPassword !== "string" || typeof body.newPassword !== "string" || body.newPassword.length < 8) {
    return NextResponse.json({ message: "Mật khẩu mới phải có ít nhất 8 ký tự." }, { status: 400 });
  }

  const result = await updateAccountPassword({ userId: session.user.id, currentPassword: body.currentPassword, newPassword: body.newPassword });
  if (!result.ok) {
    return NextResponse.json({ message: result.message, ...(result.field ? { field: result.field } : {}) }, { status: result.status });
  }
  return NextResponse.json({ message: "Đã đổi mật khẩu. Lần đăng nhập tiếp theo hãy dùng mật khẩu mới." });
}
