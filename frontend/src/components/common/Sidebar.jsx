import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarClock,
  ChevronDown,
  ChevronsUpDown,
  ClipboardList,
  Cpu,
  FileX2,
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Avatar from "./Avatar";
import BrandLogo from "./BrandLogo";
import { cn } from "../../utils/cn";

export const PRIMARY_NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Tổng quan",
    icon: LayoutDashboard,
  },
  {
    to: "/equipments",
    label: "Danh mục thiết bị",
    icon: Cpu,
  },
  {
    to: "/my-bookings",
    label: "Lịch đặt của tôi",
    icon: CalendarClock,
  },
];

export const MANAGER_NAV_ITEMS = [
  {
    to: "/manage/equipments",
    label: "Quản lý thiết bị",
    icon: Wrench,
  },
  {
    to: "/manage/bookings",
    label: "Toàn bộ lượt đặt",
    icon: ClipboardList,
  },
  {
    to: "/manage/cancellations",
    label: "Nhật ký hủy lịch",
    icon: FileX2,
  },
  {
    to: "/manage/users",
    label: "Thành viên",
    icon: Users,
  },
];

function SidebarNavItem({ item, isCollapsed, onNavigate }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={isCollapsed ? item.label : undefined}
      aria-label={isCollapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          "relative flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm whitespace-nowrap outline-hidden transition-colors",
          isActive
            ? "bg-primary-light font-medium text-primary"
            : "text-foreground/75 hover:bg-item-hover hover:text-foreground"
        )
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span
        className={cn(
          "min-w-0 flex-1 truncate transition-opacity duration-150",
          isCollapsed && "opacity-0"
        )}
      >
        {item.label}
      </span>
    </NavLink>
  );
}

function SidebarContent({ isCollapsed = false, onNavigate }) {
  const { user, isManager, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isInManagerRoute = location.pathname.startsWith("/manage");
  const [managerGroupOpen, setManagerGroupOpen] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  // Luôn mở nhóm Quản trị nếu người dùng đang đứng ở trang thuộc nhóm đó
  useEffect(() => {
    if (isInManagerRoute) {
      setManagerGroupOpen(true);
    }
  }, [isInManagerRoute]);

  // Đóng menu tài khoản khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const handleClickOutside = (event) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    if (onNavigate) onNavigate();
    await logout();
    navigate("/login", { replace: true });
  };

  const displayName = user?.fullName || user?.username || "Tài khoản";

  return (
    <div className="flex h-full flex-col">
      {/* Đầu Sidebar: px-4 + logo size-8 => tâm icon đứng yên ở 32px */}
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Về trang Tổng quan"
          className="flex items-center outline-hidden"
        >
          <BrandLogo
            textClassName={cn(
              "transition-opacity duration-150",
              isCollapsed && "opacity-0"
            )}
          />
        </Link>
      </div>

      {/* Vùng điều hướng chính */}
      <nav
        aria-label="Điều hướng chính"
        className={cn(
          "flex-1 overflow-x-hidden overflow-y-auto px-3 py-3",
          isCollapsed && "scrollbar-clean"
        )}
      >
        <div className="flex flex-col gap-1">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.to}
              item={item}
              isCollapsed={isCollapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        {/* Phân khu riêng cho Quản lý phòng Lab */}
        {isManager && (
          <div className="mt-4">
            <div className="relative flex h-10 items-center px-3">
              <span
                aria-hidden
                className={cn(
                  "h-px w-4 bg-border-strong transition-opacity duration-150",
                  !isCollapsed && "opacity-0"
                )}
              />
              <button
                type="button"
                aria-expanded={managerGroupOpen}
                inert={isCollapsed ? "" : undefined}
                onClick={() => setManagerGroupOpen((prev) => !prev)}
                className={cn(
                  "absolute inset-0 flex h-10 w-full items-center rounded-xl px-3 text-xs font-medium uppercase tracking-wide text-muted outline-hidden transition-all duration-150 hover:bg-item-hover hover:text-foreground",
                  isCollapsed && "pointer-events-none opacity-0"
                )}
              >
                <span className="truncate">Quản trị phòng Lab</span>
                <ChevronDown
                  className={cn(
                    "ml-auto size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
                    !managerGroupOpen && "-rotate-90"
                  )}
                  aria-hidden
                />
              </button>
            </div>

            <div
              inert={!managerGroupOpen ? "" : undefined}
              className={cn(
                "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
                managerGroupOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
            >
              <div className="flex min-h-0 flex-col gap-1 overflow-hidden">
                {MANAGER_NAV_ITEMS.map((item) => (
                  <SidebarNavItem
                    key={item.to}
                    item={item}
                    isCollapsed={isCollapsed}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Chân Sidebar: Hồ sơ & Hàng tài khoản */}
      <div className="shrink-0 border-t border-border px-3 py-3 space-y-1">
        <SidebarNavItem
          item={{
            to: "/profile",
            label: "Hồ sơ & Bảo mật",
            icon: Settings,
          }}
          isCollapsed={isCollapsed}
          onNavigate={onNavigate}
        />

        {user && (
          <div ref={accountMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={accountMenuOpen}
              aria-haspopup="menu"
              title={
                isCollapsed
                  ? `${displayName} (@${user.username})`
                  : undefined
              }
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              className={cn(
                "group flex h-10 w-full items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-xl px-1 text-left outline-hidden transition-colors",
                !isCollapsed && "hover:bg-item-hover",
                accountMenuOpen && !isCollapsed && "bg-item-hover"
              )}
            >
              <Avatar
                seed={user.id || user.username}
                name={user.fullName}
                username={user.username}
                bordered={false}
                className={cn(
                  "size-8 text-xs transition-shadow",
                  isCollapsed &&
                    "group-hover:ring-2 group-hover:ring-foreground/15",
                  isCollapsed && accountMenuOpen && "ring-2 ring-foreground/20"
                )}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm font-medium text-foreground transition-opacity duration-150",
                  isCollapsed && "opacity-0"
                )}
              >
                {displayName}
              </span>
              <ChevronsUpDown
                className={cn(
                  "size-4 shrink-0 text-muted transition-opacity duration-150",
                  isCollapsed && "opacity-0"
                )}
                aria-hidden
              />
            </button>

            {/* Menu tài khoản mở nổi lên trên */}
            {accountMenuOpen && (
              <div
                role="menu"
                className={cn(
                  "absolute bottom-full left-0 z-50 mb-1.5 rounded-2xl border border-border bg-surface-overlay p-1 shadow-popover",
                  isCollapsed ? "w-56" : "w-full min-w-52"
                )}
              >
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-medium text-foreground">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-muted">
                    @{user.username} ·{" "}
                    {isManager ? "Quản lý Lab" : "Thành viên"}
                  </p>
                </div>

                <div className="my-1 h-px bg-border" />

                <Link
                  to="/profile"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    if (onNavigate) onNavigate();
                  }}
                  className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm text-foreground/85 outline-hidden transition-colors hover:bg-item-hover hover:text-foreground"
                >
                  <UserRound className="size-4 shrink-0" aria-hidden />
                  <span>Hồ sơ & Đổi mật khẩu</span>
                </Link>

                <div className="my-1 h-px bg-border" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm text-foreground/85 outline-hidden transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Sidebar({
  isCollapsed,
  mobileOpen,
  onCloseMobile,
}) {
  // Hỗ trợ đóng panel trượt mobile bằng phím Escape
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Sidebar cố định trên màn rộng (lg trở lên) — mang force-dark */}
      <aside
        className={cn(
          "hidden lg:flex lg:shrink-0 lg:flex-col force-dark bg-surface text-foreground overflow-hidden",
          "transition-[width] duration-200 ease-out motion-reduce:transition-none",
          isCollapsed ? "lg:w-16" : "lg:w-64"
        )}
      >
        <SidebarContent isCollapsed={isCollapsed} />
      </aside>

      {/* Sidebar panel trượt từ trái trên màn hẹp (< lg) theo đúng đường cong 500ms/350ms */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
        aria-hidden={!mobileOpen}
      >
        {/* Lớp phủ mờ bg-black/15 */}
        <div
          onClick={onCloseMobile}
          className={cn(
            "absolute inset-0 bg-black/15 transition-opacity ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            mobileOpen ? "duration-500 opacity-100" : "duration-350 opacity-0"
          )}
        />

        {/* Khung menu trượt */}
        <aside
          aria-label="Menu điều hướng di động"
          inert={!mobileOpen ? "" : undefined}
          className={cn(
            "relative h-full w-64 max-w-[calc(100vw-3.5rem)] force-dark bg-surface text-foreground border-r border-border shadow-modal",
            "transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            mobileOpen
              ? "duration-500 translate-x-0"
              : "duration-350 -translate-x-full"
          )}
        >
          <button
            type="button"
            onClick={onCloseMobile}
            className="sr-only"
          >
            Đóng menu điều hướng
          </button>
          <SidebarContent isCollapsed={false} onNavigate={onCloseMobile} />
        </aside>
      </div>
    </>
  );
}
