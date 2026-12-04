import Link from "next/link";
import SiteHeader, { headerButtonClass } from "@/components/SiteHeader";
import { signOut } from "@/auth";
import { getSession as auth } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import AvatarEditor from "./AvatarEditor";
import AddressFields from "@/components/AddressFields";
import { avatarDisplayUrl } from "@/lib/supabase-storage";
import { addAddress, deleteAddress, sendVerifyEmail, updateProfile } from "./actions";
import EmailVerifyButton from "./EmailVerifyButton";

const inputClass = "w-full rounded-xl border border-pink-mid/40 bg-white px-4 py-3 text-sm text-pink-text outline-none transition placeholder:text-pink-text/35 focus:border-pink-deep focus:ring-2 focus:ring-pink-mid/30";
const labelClass = "mb-1.5 block text-xs font-semibold text-pink-text";
const buttonClass = "rounded-xl bg-pink-deep px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-text";

const savedMessages: Record<string, string> = {
  profile: "Thông tin cá nhân đã được lưu.",
  "avatar-saved": "Ảnh đại diện đã được lưu.",
  "avatar-deleted": "Đã xóa ảnh đại diện.",
  "address-added": "Đã thêm địa chỉ giao hàng.",
  "address-updated": "Đã cập nhật địa chỉ.",
  "address-deleted": "Đã xóa địa chỉ.",
};

export default async function CustomerPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] } },
  });
  if (!user) return null;

  const savedMessage = params.saved ? savedMessages[params.saved] : undefined;
  const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long" });

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-light via-cream to-white text-pink-text">
      <SiteHeader>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
            <button className={headerButtonClass}>
              Đăng xuất
            </button>
          </form>
      </SiteHeader>

      <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 sm:px-8 sm:py-10 lg:px-10">
        <div className="mb-7 sm:mb-9">
          <p className="text-sm font-semibold tracking-wide text-pink-deep">TÀI KHOẢN CỦA TÔI</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Thông tin cá nhân</h1>
        </div>

        {savedMessage && (
          <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {savedMessage}
          </p>
        )}

        <section className="rounded-3xl border border-pink-mid/25 bg-white/90 p-5 shadow-sm sm:p-8 lg:p-9">
          <div className="grid gap-8 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:gap-10">
          <div className="min-w-0">
          <div className="mb-6">
            <h2 className="text-lg font-bold">Hồ sơ tài khoản</h2>
          </div>

          <div className="mb-6">
            <AvatarEditor key={user.updatedAt.getTime()} avatarUrl={await avatarDisplayUrl(user.avatarUrl)} />
          </div>

          <form id="profile-form" action={updateProfile} className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="phone">Số điện thoại đăng ký</label>
              <input id="phone" type="tel" value={user.phone ?? ""} readOnly className={`${inputClass} cursor-not-allowed bg-pink-light/60`} />
              {!user.googleId && (
                <p className="mt-1 text-xs text-pink-text/55">Số điện thoại dùng để đăng nhập và không thể thay đổi.</p>
              )}
            </div>
            <div>
              <label className={labelClass} htmlFor="fullName">Họ và tên *</label>
              <input id="fullName" name="fullName" required minLength={2} maxLength={100} defaultValue={user.fullName ?? ""} className={inputClass} />
            </div>
            <div className={user.googleId ? "sm:col-span-2" : ""}>
              <label className={labelClass} htmlFor="email">Email</label>
              <div className={`flex flex-col gap-2 ${user.googleId ? "" : "sm:flex-row"}`}>
                <div className="relative min-w-0 flex-1">
                  <input id="email" type="email" value={user.email ?? ""} readOnly autoComplete="off" spellCheck={false} className={`${inputClass} cursor-not-allowed bg-pink-light/60`} />
                </div>
                {user.googleId ? (
                  <p className="text-xs text-pink-text/60">Email được liên kết với Google và không thể đổi tại đây.</p>
                ) : (
                  <Link href="/customer/change-email" className="inline-flex shrink-0 items-center justify-center rounded-xl border border-pink-mid/50 bg-white px-5 py-3 text-sm font-semibold text-pink-deep transition hover:bg-pink-light">
                    Đổi email
                  </Link>
                )}
              </div>
              {user.email && !user.emailVerifiedAt && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-amber-600">Chưa xác thực</span>
                  <EmailVerifyButton action={sendVerifyEmail} />
                </div>
              )}
            </div>
            <div className="grid gap-3 rounded-2xl bg-pink-light/60 p-4 text-sm sm:col-span-2 sm:grid-cols-3">
              <p><span className="block text-xs text-pink-text/55">Trạng thái tài khoản</span><strong>{user.status === "active" ? "Đang hoạt động" : "Đã khóa"}</strong></p>
              <p><span className="block text-xs text-pink-text/55">Ngày tạo tài khoản</span><strong>{dateFormatter.format(user.createdAt)}</strong></p>
              <p><span className="block text-xs text-pink-text/55">Đăng nhập gần nhất</span><strong>{user.lastLoginAt ? dateFormatter.format(user.lastLoginAt) : "Chưa có"}</strong></p>
            </div>
          </form>
          </div>

        <div className="min-w-0 border-t border-pink-mid/25 pt-7 xl:border-l xl:border-t-0 xl:pl-10 xl:pt-0">
          <div className="mb-6">
            <h2 className="text-lg font-bold">Địa chỉ giao hàng</h2>
          </div>

          {user.addresses.length > 0 ? (
            <div className="space-y-4">
              {user.addresses.map((address) => (
                <article key={address.id} className="rounded-2xl border border-pink-mid/25 bg-white p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Địa chỉ {address.isDefault && <span className="ml-2 rounded-full bg-pink-light px-2.5 py-1 text-xs font-medium text-pink-deep">Mặc định</span>}</h3>
                  <form action={deleteAddress}>
                      <input type="hidden" name="id" value={address.id} />
                      <button className="text-xs font-medium text-rose-600 hover:underline">Xóa địa chỉ</button>
                    </form>
                  </div>
                  <p className="mb-4 text-xs text-pink-text/60">
                    Người nhận: {address.recipientName} · {address.phone || "Chưa có số điện thoại trong hồ sơ"}
                  </p>
                  <AddressFields
                    idPrefix={`address-${address.id}`}
                    streetName={`street_${address.id}`}
                    provinceName={`province_${address.id}`}
                    wardName={`ward_${address.id}`}
                    initialAddressLine={address.addressLine}
                    initialProvince={address.province ?? ""}
                    formId="profile-form"
                    inputClass={inputClass}
                    labelClass={labelClass}
                  />
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {user.addresses.length > 1 && !address.isDefault && (
                      <label className="flex items-center gap-2 self-center text-sm text-pink-text/80">
                        <input form="profile-form" type="checkbox" name="defaultAddressId" value={address.id} className="h-4 w-4 accent-pink-deep" />
                        Đặt làm địa chỉ mặc định
                      </label>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mb-5 rounded-2xl bg-pink-light/60 p-4 text-sm text-pink-text/65">Bạn chưa lưu địa chỉ giao hàng nào.</p>
          )}

          <details className="mt-5 rounded-2xl border border-dashed border-pink-mid/60 p-4 sm:p-5">
            <summary className="cursor-pointer font-semibold text-pink-deep">Thêm địa chỉ mới</summary>
            <form action={addAddress} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><AddressFields idPrefix="new-address" streetName="street" provinceName="province" wardName="ward" inputClass={inputClass} labelClass={labelClass} /></div>
              <label className="flex items-center gap-2 self-center text-sm text-pink-text/80">
                <input type="checkbox" name="isDefault" className="h-4 w-4 accent-pink-deep" />
                Đặt làm địa chỉ mặc định
              </label>
              <div className="sm:col-span-2">
                <button className={buttonClass}>Thêm địa chỉ</button>
              </div>
            </form>
          </details>
        </div>
        </div>

        <div className="mt-8 flex flex-col gap-5 rounded-2xl border border-pink-mid/20 bg-pink-light/35 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div>
              <h2 className="font-semibold text-pink-deep">Mật khẩu</h2>
              <p className="mt-1 text-sm text-pink-text/70">Cập nhật mật khẩu đăng nhập cho tài khoản của bạn.</p>
            </div>
            <Link href="/account/password" className="inline-flex items-center justify-center rounded-xl border border-pink-mid/50 bg-white px-5 py-3 text-sm font-semibold text-pink-deep transition hover:bg-pink-light">Đổi mật khẩu</Link>
          </div>
          <button form="profile-form" className={`${buttonClass} self-end sm:self-auto`}>Lưu thông tin</button>
        </div>

        </section>
      </div>
    </main>
  );
}
