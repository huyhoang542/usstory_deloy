import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export type PasswordUpdateResult =
  | { ok: true }
  | { ok: false; status: number; field?: "currentPassword" | "newPassword" | "confirmPassword"; message: string };

export async function updateAccountPassword(input: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<PasswordUpdateResult> {
  if (input.newPassword.length < 8) {
    return { ok: false, status: 400, field: "newPassword", message: "Mật khẩu mới cần có ít nhất 8 ký tự." };
  }

  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { passwordHash: true, googleId: true },
  });
  if (!user) return { ok: false, status: 404, message: "Không tìm thấy tài khoản." };
  if (user.googleId) {
    return { ok: false, status: 400, field: "currentPassword", message: "Tài khoản này đăng nhập bằng Google và không có mật khẩu riêng để đổi." };
  }
  if (!user.passwordHash) {
    return { ok: false, status: 400, field: "currentPassword", message: "Tài khoản chưa có mật khẩu. Hãy dùng chức năng đặt lại mật khẩu trước." };
  }
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    return { ok: false, status: 400, field: "currentPassword", message: "Mật khẩu hiện tại không khớp. Mật khẩu chưa được thay đổi." };
  }

  const updated = await prisma.user.updateMany({
    where: { id: input.userId, googleId: null, status: "active", passwordHash: user.passwordHash },
    data: { passwordHash: await bcrypt.hash(input.newPassword, 10) },
  });
  if (updated.count !== 1) {
    return { ok: false, status: 409, message: "Thông tin tài khoản vừa thay đổi. Hãy đăng nhập lại rồi thử lần nữa." };
  }

  return { ok: true };
}
