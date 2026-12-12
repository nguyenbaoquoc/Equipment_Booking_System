import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { changeMyPasswordApi } from "../services/userService";
import Avatar from "../components/common/Avatar";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import { cn } from "../utils/cn";

export default function ProfilePage() {
  const { user, isManager, updateProfile } = useAuth();

  // Trạng thái khối 1: Cập nhật họ và tên
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [profileError, setProfileError] = useState("");
  const [profileFieldError, setProfileFieldError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Trạng thái khối 2: Đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordServerError, setPasswordServerError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  useEffect(() => {
    if (user?.fullName !== undefined) {
      setFullName(user.fullName || "");
    }
  }, [user?.fullName]);

  const savedFullName = (user?.fullName || "").trim();
  const trimmedFullName = fullName.trim();
  const isProfileDirty = trimmedFullName !== savedFullName;

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setProfileError("");
    setProfileFieldError("");
    setProfileSaved(false);

    if (!trimmedFullName) {
      setProfileFieldError("Họ và tên không được để trống.");
      return;
    }
    if (trimmedFullName.length > 255) {
      setProfileFieldError("Họ và tên tối đa 255 ký tự.");
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({ fullName: trimmedFullName });
      setProfileSaved(true);
    } catch (err) {
      setProfileError(
        err.response?.data?.message ||
          "Không thể cập nhật thông tin cá nhân lúc này."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordServerError("");
    setPasswordSaved(false);

    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = "Chưa nhập mật khẩu hiện tại.";
    }
    if (!newPassword) {
      nextErrors.newPassword = "Chưa nhập mật khẩu mới.";
    } else if (newPassword.length < 6) {
      nextErrors.newPassword = "Mật khẩu mới phải có ít nhất 6 ký tự.";
    } else if (currentPassword && newPassword === currentPassword) {
      nextErrors.newPassword =
        "Mật khẩu mới cần khác với mật khẩu đang sử dụng.";
    }

    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSavingPassword(true);
    try {
      await changeMyPasswordApi({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordSaved(true);
    } catch (err) {
      setPasswordServerError(
        err.response?.data?.message ||
          "Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 py-2">
      {/* KHỐI 1: THÔNG TIN TÀI KHOẢN */}
      <section aria-labelledby="section-account-info" className="space-y-3">
        <div>
          <h2
            id="section-account-info"
            className="text-lg font-semibold text-foreground"
          >
            Thông tin tài khoản
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Tên hiển thị của bạn trên lịch đặt thiết bị và nhật ký phòng Lab.
          </p>
        </div>

        {profileError && <Banner tone="error" description={profileError} />}

        <form
          onSubmit={handleSaveProfile}
          noValidate
          className="divide-y divide-border rounded-2xl border border-border-strong bg-surface"
        >
          {/* Hàng ảnh đại diện chữ cái đầu (giữ theo tên đã lưu, không nhảy thành '?' khi xóa ô) */}
          <div className="grid gap-3 px-4 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center sm:gap-6 sm:px-6">
            <span className="text-sm font-medium text-foreground">
              Nhận diện
            </span>
            <div className="flex min-w-0 items-center gap-3.5">
              <Avatar
                seed={user?.id || user?.username}
                name={user?.fullName}
                username={user?.username}
                className="size-12 text-base"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {user?.fullName || user?.username}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-medium",
                      isManager
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-zinc-100 text-zinc-700"
                    )}
                  >
                    {isManager ? (
                      <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
                    ) : (
                      <UserRound className="size-3.5 shrink-0" aria-hidden />
                    )}
                    <span>
                      {isManager
                        ? "Quản lý phòng Lab (MANAGER)"
                        : "Thành viên (MEMBER)"}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hàng tên đăng nhập chỉ đọc */}
          <div className="grid gap-1 px-4 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center sm:gap-6 sm:px-6">
            <span className="text-sm font-medium text-foreground">
              Tên đăng nhập
            </span>
            <div className="min-w-0">
              <p className="font-mono text-sm font-medium text-foreground">
                @{user?.username}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Định danh tài khoản cố định, không thể thay đổi.
              </p>
            </div>
          </div>

          {/* Hàng sửa Họ và tên (sm:items-start giữ nhãn thẳng tâm ô nhập) */}
          <div className="grid gap-2 px-4 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start sm:gap-6 sm:px-6">
            <div className="flex items-center sm:min-h-11 md:min-h-10">
              <label
                htmlFor="profile-fullname"
                className="cursor-pointer text-sm font-medium text-foreground"
              >
                Họ và tên <span className="text-red-600">*</span>
              </label>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setProfileSaved(false);
                  if (profileFieldError) setProfileFieldError("");
                }}
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-4 text-base text-foreground outline-hidden transition-colors md:h-10 md:text-sm",
                  profileFieldError
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {profileFieldError && (
                <p className="text-xs text-red-600">{profileFieldError}</p>
              )}
            </div>
          </div>

          {/* Chân card Lưu thay đổi */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl bg-background/60 px-4 py-3 sm:px-6">
            <div>
              {profileSaved && !isProfileDirty ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Check className="size-4 shrink-0" aria-hidden />
                  <span>Đã lưu họ và tên mới</span>
                </span>
              ) : (
                <span className="text-xs text-muted">
                  Thay đổi họ và tên sẽ cập nhật ngay trên toàn hệ thống.
                </span>
              )}
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={!isProfileDirty}
              isLoading={savingProfile}
              className="min-h-10"
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </section>

      {/* KHỐI 2: BẢO MẬT & ĐỔI MẬT KHẨU */}
      <section aria-labelledby="section-change-password" className="space-y-3">
        <div>
          <h2
            id="section-change-password"
            className="text-lg font-semibold text-foreground"
          >
            Đổi mật khẩu
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Nhập mật khẩu hiện tại để thiết lập mật khẩu mới cho tài khoản.
          </p>
        </div>

        {passwordServerError && (
          <Banner tone="error" description={passwordServerError} />
        )}

        <form
          onSubmit={handleChangePassword}
          noValidate
          className="divide-y divide-border rounded-2xl border border-border-strong bg-surface"
        >
          {/* Mật khẩu hiện tại */}
          <div className="grid gap-2 px-4 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start sm:gap-6 sm:px-6">
            <div className="flex items-center sm:min-h-11 md:min-h-10">
              <label
                htmlFor="current-password"
                className="cursor-pointer text-sm font-medium text-foreground"
              >
                Mật khẩu hiện tại <span className="text-red-600">*</span>
              </label>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordSaved(false);
                    if (passwordErrors.currentPassword) {
                      setPasswordErrors((prev) => ({
                        ...prev,
                        currentPassword: "",
                      }));
                    }
                  }}
                  className={cn(
                    "h-11 w-full rounded-xl border bg-surface px-4 pr-11 text-base text-foreground outline-hidden transition-colors md:h-10 md:text-sm",
                    passwordErrors.currentPassword
                      ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                      : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  aria-label={
                    showCurrentPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                  }
                  className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-lg text-muted outline-hidden hover:text-foreground"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <p className="text-xs text-red-600">
                  {passwordErrors.currentPassword}
                </p>
              )}
            </div>
          </div>

          {/* Mật khẩu mới */}
          <div className="grid gap-2 px-4 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start sm:gap-6 sm:px-6">
            <div className="flex items-center sm:min-h-11 md:min-h-10">
              <label
                htmlFor="new-password"
                className="cursor-pointer text-sm font-medium text-foreground"
              >
                Mật khẩu mới <span className="text-red-600">*</span>
              </label>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordSaved(false);
                    if (passwordErrors.newPassword) {
                      setPasswordErrors((prev) => ({
                        ...prev,
                        newPassword: "",
                      }));
                    }
                  }}
                  className={cn(
                    "h-11 w-full rounded-xl border bg-surface px-4 pr-11 text-base text-foreground outline-hidden transition-colors md:h-10 md:text-sm",
                    passwordErrors.newPassword
                      ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                      : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-lg text-muted outline-hidden hover:text-foreground"
                >
                  {showNewPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>
              {passwordErrors.newPassword ? (
                <p className="text-xs text-red-600">
                  {passwordErrors.newPassword}
                </p>
              ) : (
                <p className="text-xs text-muted">Ít nhất 6 ký tự</p>
              )}
            </div>
          </div>

          {/* Chân card Cập nhật mật khẩu */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl bg-background/60 px-4 py-3 sm:px-6">
            <div>
              {passwordSaved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Check className="size-4 shrink-0" aria-hidden />
                  <span>Đã đổi mật khẩu thành công</span>
                </span>
              ) : (
                <span className="text-xs text-muted">
                  Sử dụng mật khẩu mới cho lần đăng nhập kế tiếp.
                </span>
              )}
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={!currentPassword && !newPassword}
              isLoading={savingPassword}
              className="min-h-10"
            >
              Cập nhật mật khẩu
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
