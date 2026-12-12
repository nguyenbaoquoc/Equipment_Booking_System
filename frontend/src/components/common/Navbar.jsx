import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Cpu, LogOut, Menu, ShieldCheck, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Navbar() {
  const { user, isManager, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    isActive
      ? "px-3 py-2 rounded-lg text-sm font-semibold bg-blue-50 text-blue-700"
      : "px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo & Brand */}
        <Link
          to="/equipments"
          className="flex items-center gap-2.5 text-slate-900 font-bold text-lg shrink-0"
        >
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Cpu className="w-5 h-5" />
          </span>
          <span className="hidden sm:inline">LEBS Lab Booking</span>
          <span className="sm:hidden">LEBS</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/equipments" className={navLinkClass}>
            Danh mục thiết bị
          </NavLink>
        </nav>

        {/* User Info & Logout */}
        <div className="hidden md:flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                {isManager ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-slate-800">
                  {user.fullName || user.username}
                </p>
                <p className="text-xs text-slate-500">
                  {isManager ? "Quản lý (MANAGER)" : "Thành viên (MEMBER)"}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Mở menu"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3">
          <nav className="flex flex-col gap-1">
            <NavLink
              to="/equipments"
              className={navLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              Danh mục thiết bị
            </NavLink>
          </nav>

          {user && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {user.fullName || user.username}
                </p>
                <p className="text-xs text-slate-500">
                  {isManager ? "Quản lý (MANAGER)" : "Thành viên (MEMBER)"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
