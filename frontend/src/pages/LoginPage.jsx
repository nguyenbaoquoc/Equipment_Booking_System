import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthSplitLayout from "../components/auth/AuthSplitLayout";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import { cn } from "../utils/cn";

export default function LoginPage() {
  const { isAuthenticated, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const prefilledUsername = location.state?.registeredUsername || "";
  const [justRegistered, setJustRegistered] = useState(
    Boolean(location.state?.justRegistered)
  );

  const [username, setUsername] = useState(prefilledUsername);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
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
    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      nextErrors.username = "Chưa nhập tên đăng nhập.";
    }
    if (!password) {
      nextErrors.password = "Chưa nhập mật khẩu.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedUsername, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const serverMessage = err.response?.data?.message;
      if (serverMessage) {
        setServerError(serverMessage);
      } else if (err.response?.status === 401) {
        setServerError("Tên đăng nhập hoặc mật khẩu không chính xác.");
      } else {
        setServerError(
          "Không thể kết nối tới máy chủ. Vui lòng kiểm tra Backend cổng 8080."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Đăng nhập hệ thống"
      subtitle="Sử dụng tài khoản thành viên hoặc quản lý phòng Lab để tiếp tục."
    >
      {justRegistered && !serverError && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-emerald-700"
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-emerald-800">
              Tạo tài khoản thành công
            </p>
            <p className="mt-0.5 text-foreground/80">
              Tên đăng nhập <span className="font-medium">{prefilledUsername}</span>{" "}
              đã được điền sẵn. Vui lòng nhập mật khẩu để vào hệ thống.
            </p>
          </div>
        </div>
      )}

      {serverError && (
        <Banner tone="error" description={serverError} className="mb-5" />
      )}

      {showForgotHelp && (
        <Banner
          tone="info"
          title="Cấp lại mật khẩu nội bộ"
          description="Hệ thống phòng Lab không dùng email tự động đặt lại mật khẩu. Vui lòng liên hệ Quản lý phòng Lab (MANAGER) để được hỗ trợ cấp lại."
          onDismiss={() => setShowForgotHelp(false)}
          className="mb-5"
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Tên đăng nhập */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-username"
            className="block w-fit cursor-pointer text-sm font-medium text-foreground"
          >
            Tên đăng nhập
          </label>
          <input
            id="login-username"
            type="text"
            autoComplete="username"
            autoFocus={!prefilledUsername}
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
          <p className="min-h-4 text-xs text-red-600">
            {fieldErrors.username || ""}
          </p>
        </div>

        {/* Mật khẩu + Link Quên mật khẩu đặt sau ô trong DOM theo luật Tab */}
        <div className="relative space-y-1.5">
          <label
            htmlFor="login-password"
            className="block w-fit cursor-pointer text-sm font-medium text-foreground"
          >
            Mật khẩu
          </label>

          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              autoFocus={Boolean(prefilledUsername)}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (justRegistered) {
                  setJustRegistered(false);
                }
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }
              }}
              placeholder="Nhập mật khẩu"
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

          <button
            type="button"
            onClick={() => setShowForgotHelp((prev) => !prev)}
            className="absolute top-0 right-0 text-sm font-normal text-foreground outline-hidden hover:underline"
          >
            Quên mật khẩu?
          </button>

          <p className="min-h-4 text-xs text-red-600">
            {fieldErrors.password || ""}
          </p>
        </div>

        <Button
          type="submit"
          variant="primary"
          isLoading={submitting}
          className="mt-2 min-h-12 w-full"
        >
          Đăng nhập
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản thành viên?{" "}
        <Link
          to="/register"
          className="font-medium text-primary outline-hidden hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
