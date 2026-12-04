import { requireApiRole } from "@/lib/guard";
import { updateAccountPassword } from "@/lib/password-update";

export async function PATCH(request: Request) {
  const access = await requireApiRole("admin", "customer");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null) as {
    currentPassword?: unknown;
    newPassword?: unknown;
    confirmPassword?: unknown;
  } | null;

  if (typeof body?.currentPassword !== "string" || !body.currentPassword) {
    return Response.json({ field: "currentPassword", message: "Nhập mật khẩu hiện tại." }, { status: 400 });
  }
  if (typeof body.newPassword !== "string") {
    return Response.json({ field: "newPassword", message: "Nhập mật khẩu mới." }, { status: 400 });
  }
  if (typeof body.confirmPassword !== "string" || body.newPassword !== body.confirmPassword) {
    return Response.json({ field: "confirmPassword", message: "Mật khẩu mới và phần nhập lại không khớp." }, { status: 400 });
  }

  const result = await updateAccountPassword({
    userId: access.session.user.id,
    currentPassword: body.currentPassword,
    newPassword: body.newPassword,
  });
  if (!result.ok) {
    return Response.json({ message: result.message, ...(result.field ? { field: result.field } : {}) }, { status: result.status });
  }

  return Response.json({ message: "Đã đổi mật khẩu. Lần đăng nhập tiếp theo hãy dùng mật khẩu mới." });
}
