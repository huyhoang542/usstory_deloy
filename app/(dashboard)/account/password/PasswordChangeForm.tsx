"use client";

import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import Link from "next/link";

type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";
type FormErrors = Partial<Record<PasswordField, string>>;

export default function PasswordChangeForm({ cancelHref }: { cancelHref: string }) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const currentPassword = String(values.get("currentPassword") ?? "");
    const newPassword = String(values.get("newPassword") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");
    const nextErrors: FormErrors = {};

    if (!currentPassword) nextErrors.currentPassword = "Nhập mật khẩu hiện tại.";
    if (newPassword.length < 8) nextErrors.newPassword = "Mật khẩu mới cần có ít nhất 8 ký tự.";
    if (newPassword !== confirmPassword) nextErrors.confirmPassword = "Mật khẩu mới và phần nhập lại không khớp.";
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await response.json().catch(() => null) as { message?: string; field?: PasswordField } | null;
      if (!response.ok) {
        const text = data?.message || "Không thể đổi mật khẩu. Vui lòng thử lại.";
        if (data?.field) setErrors({ [data.field]: text });
        setMessage({ type: "error", text });
        return;
      }

      form.reset();
      setErrors({});
      setMessage({ type: "success", text: data?.message || "Đã đổi mật khẩu thành công." });
    } catch {
      setMessage({ type: "error", text: "Không kết nối được. Kiểm tra mạng rồi thử lại." });
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20";
  const fields: { name: PasswordField; label: string; autoComplete: string; minLength?: number }[] = [
    { name: "currentPassword", label: "Mật khẩu hiện tại", autoComplete: "current-password" },
    { name: "newPassword", label: "Mật khẩu mới", autoComplete: "new-password", minLength: 8 },
    { name: "confirmPassword", label: "Nhập lại mật khẩu mới", autoComplete: "new-password", minLength: 8 },
  ];

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {message && <p role={message.type === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-xl border px-4 py-3 text-sm ${message.type === "error" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{message.text}</p>}
      <div className="grid grid-cols-1 gap-4">
        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="mb-1.5 block text-sm font-medium text-stone-700">{field.label} *</label>
            <input
              id={field.name}
              name={field.name}
              type="password"
              required
              minLength={field.minLength}
              autoComplete={field.autoComplete}
              aria-invalid={Boolean(errors[field.name])}
              aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
              onChange={() => {
                setErrors((current) => ({ ...current, [field.name]: undefined }));
                setMessage(null);
              }}
              className={`${inputClass} ${errors[field.name] ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20" : ""}`}
            />
            {errors[field.name] && <p id={`${field.name}-error`} className="mt-1.5 text-xs text-rose-700">{errors[field.name]}</p>}
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-500">Mật khẩu mới cần ít nhất 8 ký tự. Mật khẩu hiện tại sẽ không thay đổi nếu xác nhận thất bại.</p>
      <div className="grid grid-cols-2 gap-3">
        <Link href={cancelHref} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50">
          Hủy
        </Link>
        <button type="submit" disabled={saving} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-700 disabled:cursor-wait disabled:opacity-60">
          <KeyRound className="h-4 w-4" />{saving ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
        </button>
      </div>
    </form>
  );
}
