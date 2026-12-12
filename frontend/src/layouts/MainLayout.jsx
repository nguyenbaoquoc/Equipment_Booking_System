import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  CalendarPlus,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/common/Sidebar";

const ROUTE_TITLES = {
  "/dashboard": "Tổng quan phòng Lab",
  "/equipments": "Danh mục thiết bị",
  "/my-bookings": "Lịch đặt của tôi",
  "/profile": "Hồ sơ & Bảo mật",
  "/manage/equipments": "Quản lý thiết bị",
  "/manage/bookings": "Toàn bộ lượt đặt",
  "/manage/cancellations": "Nhật ký hủy lịch",
  "/manage/users": "Thành viên phòng Lab",
};

function resolveHeaderInfo(pathname) {
  if (ROUTE_TITLES[pathname]) {
    return { title: ROUTE_TITLES[pathname], isDetailChild: false };
  }
  if (pathname.startsWith("/equipments/")) {
    return {
      title: "Danh mục thiết bị",
      parentHref: "/equipments",
      isDetailChild: true,
    };
  }
  return { title: "Hệ thống Đặt lịch Thiết bị", isDetailChild: false };
}

export default function MainLayout() {
  const { isManager } = useAuth();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerInfo = resolveHeaderInfo(location.pathname);
  const showQuickBookAction = !location.pathname.startsWith("/equipments");

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh Header vùng nội dung (h-16, nền trắng --surface, đường kẻ ngang border-border) */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {/* Nút mở panel trượt ở màn hẹp */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu điều hướng"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground lg:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>

            {/* Nút thu gọn / mở rộng Sidebar ở màn rộng */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={
                sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"
              }
              aria-expanded={!sidebarCollapsed}
              title={
                sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"
              }
              className="hidden size-10 shrink-0 items-center justify-center rounded-xl text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden />
              )}
            </button>

            {/* Đảm bảo đúng luật 1 thẻ h1 duy nhất mỗi trang (shell.md) */}
            {headerInfo.isDetailChild ? (
              <Link
                to={headerInfo.parentHref}
                className="truncate text-sm font-medium text-muted outline-hidden hover:text-foreground"
              >
                {headerInfo.title}
              </Link>
            ) : (
              <h1 className="truncate text-base font-semibold text-foreground">
                {headerInfo.title}
              </h1>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isManager && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
                <span>Quản lý Lab</span>
              </span>
            )}

            {showQuickBookAction && (
              <Link
                to="/equipments"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
              >
                <CalendarPlus className="size-4 shrink-0" aria-hidden />
                <span className="hidden sm:inline">Đặt thiết bị</span>
                <span className="sm:hidden">Đặt lịch</span>
              </Link>
            )}
          </div>
        </header>

        {/* Vùng nội dung chính theo chuẩn p-4 sm:p-6 */}
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto w-full max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
