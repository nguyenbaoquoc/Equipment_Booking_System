import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, X } from "lucide-react";
import { createUserApi } from "../../services/userService";
import Banner from "../common/Banner";
import Button from "../common/Button";
import { cn } from "../../utils/cn";

const ROLE_OPTIONS = [
  {
    value: "MEMBER",
    label: "Thành viên (MEMBER)",
    description: "Tra cứu thiết bị, đặt lịch sử dụng và tự hủy ca của mình.",
  },
  {
    value: "MANAGER",
    label: "Quản lý phòng Lab (MANAGER)",
    description:
      "Toàn quyền quản trị thiết bị, lượt đặt, nhật ký hủy và thành viên.",
  },
];

export default function CreateUserModal({ open, onClose, onCreated }) {
  const firstInputRef = useRef(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("MEMBER");

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    setFullName("");
    setUsername("");
    setPassword("");
    setShowPassword(false);
    setRole("MEMBER");
    setFieldErrors({});
    setServerError("");

    const frame = window.requestAnimationFrame(() => {
      firstInputRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setServerError("");

    const nextErrors = {};
    const cleanName = fullName.trim();
    const cleanUser = username.trim();

    if (!cleanName) {
      nextErrors.fullName = "Chưa nhập họ và tên.";
    } else if (cleanName.length > 255) {
      nextErrors.fullName = "Họ và tên tối đa 255 ký tự.";
    }

    if (!cleanUser) {
      nextErrors.username = "Chưa nhập tên đăng nhập.";
    } else if (cleanUser.length < 3 || cleanUser.length > 50) {
      nextErrors.username = "Tên đăng nhập phải từ 3 đến 50 ký tự.";
    } else if (/\s/.test(cleanUser)) {
      nextErrors.username = "Tên đăng nhập không được chứa khoảng trắng.";
    }

    if (!password) {
      nextErrors.password = "Chưa nhập mật khẩu ban đầu.";
    } else if (password.length < 6) {
      nextErrors.password = "Mật khẩu phải có ít nhất 6 ký tự.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createUserApi({
        username: cleanUser,
        password,
        fullName: cleanName,
        role,
      });
      if (onCreated) onCreated(created);
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          "Không thể tạo tài khoản mới. Vui lòng kiểm tra lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Modal có ô nhập nên bấm ra ngoài không đóng (I20) */}
      <div className="fixed inset-0 bg-black/30" aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        className="relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-modal"
      >
        {/* Header cố định */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 pt-5 pb-4">
          <div className="min-w-0 flex-1 pr-2">
            <h2
              id="create-user-title"
              className="text-lg font-semibold text-foreground"
            >
              Tạo tài khoản nội bộ
            </h2>
            <p className="mt-2 text-sm/6 text-muted text-pretty">
              Cấp tài khoản mới và gán vai trò truy cập cho thành viên phòng Lab.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại tạo tài khoản"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* Thân cuộn */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <form
            id="create-user-form"
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4"
          >
            {serverError && <Banner tone="error" description={serverError} />}

            {/* Họ và tên */}
            <div className="space-y-1.5">
              <label
                htmlFor="create-user-fullname"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Họ và tên <span className="text-red-600">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="create-user-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                  }
                }}
                placeholder="Ví dụ: Nguyễn Thị Phương Thảo"
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-3.5 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:h-10 md:text-sm",
                  fieldErrors.fullName
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Tên đăng nhập */}
            <div className="space-y-1.5">
              <label
                htmlFor="create-user-username"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Tên đăng nhập <span className="text-red-600">*</span>
              </label>
              <input
                id="create-user-username"
                type="text"
                autoComplete="off"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) {
                    setFieldErrors((prev) => ({ ...prev, username: "" }));
                  }
                }}
                placeholder="3 - 50 ký tự, viết liền"
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-3.5 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:h-10 md:text-sm",
                  fieldErrors.username
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {fieldErrors.username && (
                <p className="text-xs text-red-600">{fieldErrors.username}</p>
              )}
            </div>

            {/* Mật khẩu ban đầu */}
            <div className="space-y-1.5">
              <label
                htmlFor="create-user-password"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Mật khẩu ban đầu <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="create-user-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  placeholder="Nhập mật khẩu khởi tạo"
                  className={cn(
                    "h-11 w-full rounded-xl border bg-surface px-3.5 pr-11 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:h-10 md:text-sm",
                    fieldErrors.password
                      ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                      : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-lg text-muted outline-hidden hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-xs text-red-600">{fieldErrors.password}</p>
              ) : (
                <p className="text-xs text-muted">Ít nhất 6 ký tự</p>
              )}
            </div>

            {/* Chọn vai trò */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Vai trò hệ thống <span className="text-red-600">*</span>
              </legend>
              <div className="space-y-2">
                {ROLE_OPTIONS.map((opt) => {
                  const selected = role === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                        selected
                          ? "border-primary bg-primary-light/50"
                          : "border-border-strong bg-surface hover:bg-surface-hover"
                      )}
                    >
                      <input
                        type="radio"
                        name="create-user-role"
                        value={opt.value}
                        checked={selected}
                        onChange={() => setRole(opt.value)}
                        className="mt-0.5 size-4 accent-primary"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-foreground">
                          {opt.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted text-pretty">
                          {opt.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </form>
        </div>

        {/* Footer cố định */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 md:min-h-10"
          >
            Hủy
          </Button>
          <Button
            type="submit"
            form="create-user-form"
            variant="primary"
            isLoading={submitting}
            className="min-h-11 md:min-h-10"
          >
            Tạo tài khoản
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
