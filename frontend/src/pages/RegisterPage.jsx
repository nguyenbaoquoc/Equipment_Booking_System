import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthSplitLayout from "../components/auth/AuthSplitLayout";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import { cn } from "../utils/cn";

export default function RegisterPage() {
  const { isAuthenticated, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const nextErrors = {};
    const trimmedFullName = fullName.trim();
    const trimmedUsername = username.trim();

    if (!trimmedFullName) {
      nextErrors.fullName = "Chưa nhập họ và tên.";
    } else if (trimmedFullName.length > 255) {
      nextErrors.fullName = "Họ và tên tối đa 255 ký tự.";
    }

    if (!trimmedUsername) {
      nextErrors.username = "Chưa nhập tên đăng nhập.";
    } else if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
      nextErrors.username = "Tên đăng nhập phải từ 3 đến 50 ký tự.";
    }

    if (!password) {
      nextErrors.password = "Chưa nhập mật khẩu.";
    } else if (password.length < 6) {
      nextErrors.password = "Mật khẩu phải có ít nhất 6 ký tự.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: trimmedFullName,
        username: trimmedUsername,
        password,
      });

      navigate("/login", {
        replace: true,
        state: {
          registeredUsername: trimmedUsername,
          justRegistered: true,
        },
      });
    } catch (err) {
      const serverMessage = err.response?.data?.message;
      if (serverMessage) {
        setServerError(serverMessage);
      } else if (err.response?.status === 409) {
        setServerError("Tên đăng nhập đã tồn tại trong hệ thống.");
      } else {
        setServerError(
          "Không thể đăng ký tài khoản lúc này. Vui lòng kiểm tra kết nối máy chủ."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Tạo tài khoản thành viên"
      subtitle="Đăng ký tài khoản mới để tra cứu thiết bị và đặt lịch sử dụng phòng Lab."
    >
      {serverError && (
        <Banner tone="error" description={serverError} className="mb-5" />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Họ và tên */}
        <div className="space-y-1.5">
          <label
            htmlFor="register-fullname"
            className="block w-fit cursor-pointer text-sm font-medium text-foreground"
          >
            Họ và tên <span className="text-red-600">*</span>
          </label>
          <input
            id="register-fullname"
            type="text"
            autoComplete="name"
            autoFocus
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: "" }));
              }
            }}
            placeholder="Nhập họ và tên"
            className={cn(
              "h-12 w-full rounded-xl border bg-surface px-4 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
              fieldErrors.fullName
                ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
            )}
          />
          <p className="min-h-4 text-xs text-red-600">
            {fieldErrors.fullName || ""}
          </p>
        </div>

        {/* Tên đăng nhập */}
        <div className="space-y-1.5">
          <label
            htmlFor="register-username"
            className="block w-fit cursor-pointer text-sm font-medium text-foreground"
          >
            Tên đăng nhập <span className="text-red-600">*</span>
          </label>
          <input
            id="register-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrors.username) {
                setFieldErrors((prev) => ({ ...prev, username: "" }));
              }
            }}
            placeholder="Nhập tên đăng nhập"
            className={cn(
              "h-12 w-full rounded-xl border bg-surface px-4 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
              fieldErrors.username
                ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
            )}
          />
          {fieldErrors.username ? (
            <p className="min-h-4 text-xs text-red-600">{fieldErrors.username}</p>
          ) : (
            <p className="min-h-4 text-xs text-muted">Từ 3 đến 50 ký tự</p>
          )}
        </div>

        {/* Mật khẩu (có nút mắt xem lại, không lặp ô nhập lại mật khẩu) */}
        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="block w-fit cursor-pointer text-sm font-medium text-foreground"
          >
            Mật khẩu <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }
              }}
              placeholder="Tạo mật khẩu"
              className={cn(
                "h-12 w-full rounded-xl border bg-surface px-4 pr-11 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
                fieldErrors.password
                  ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                  : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-lg text-muted outline-hidden hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p className="min-h-4 text-xs text-red-600">{fieldErrors.password}</p>
          ) : (
            <p className="min-h-4 text-xs text-muted">Ít nhất 6 ký tự</p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          isLoading={submitting}
          className="mt-2 min-h-12 w-full"
        >
          Tạo tài khoản
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link
          to="/login"
          className="font-medium text-primary outline-hidden hover:underline"
        >
          Quay lại đăng nhập
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
