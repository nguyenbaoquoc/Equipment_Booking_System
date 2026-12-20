import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ClipboardList,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  deleteUserByIdApi,
  getAllUsersApi,
  updateUserRoleApi,
} from "../services/userService";
import CreateUserModal from "../components/users/CreateUserModal";
import ActionMenu from "../components/common/ActionMenu";
import Avatar from "../components/common/Avatar";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Pagination from "../components/common/Pagination";
import { cn } from "../utils/cn";

const ROLE_TABS = [
  { value: "ALL", label: "Tất cả" },
  { value: "MANAGER", label: "Quản lý phòng Lab" },
  { value: "MEMBER", label: "Thành viên" },
];

const ROLE_CHOICES = [
  {
    value: "MEMBER",
    label: "Thành viên",
    description: "Tra cứu máy, đặt lịch và tự hủy ca của bản thân.",
  },
  {
    value: "MANAGER",
    label: "Quản lý phòng Lab",
    description: "Quản lý thiết bị, toàn bộ lượt đặt và phân quyền.",
  },
];

function getRoleLabel(role) {
  return role === "MANAGER" ? "Quản lý phòng Lab" : "Thành viên";
}

// Ô chọn vai trò tại chỗ: luôn hiện ChevronDown thẳng cột (grid chồng nhãn dài nhất theo members.md)
function InlineRoleSelect({ user, isSelf, isUpdating, onChangeRole }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = menuRef.current ? menuElWidth(menuRef.current) : 272;
    const menuHeight = menuRef.current ? menuRef.current.offsetHeight : 148;

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12;

    const top = openUpward
      ? Math.max(8, rect.top - menuHeight - 6)
      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 6);

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - menuWidth - 8)
    );

    setCoords({ top, left });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => setOpen(false);

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open]);

  if (isSelf) {
    return (
      <span className="inline-flex h-8 items-center px-2 text-sm text-foreground/80">
        {getRoleLabel(user.role)}
      </span>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={isUpdating}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex h-8 items-center gap-2 rounded-lg px-2 text-sm text-foreground outline-hidden transition-colors",
          "hover:bg-foreground/8 aria-expanded:bg-foreground/8",
          "disabled:cursor-wait disabled:opacity-60"
        )}
      >
        {/* Grid chồng 2 nhãn để nút luôn rộng bằng nhãn dài nhất -> ChevronDown thẳng 1 cột */}
        <span className="grid text-left">
          {ROLE_CHOICES.map((opt) => (
            <span
              key={opt.value}
              aria-hidden={opt.value !== user.role}
              className={cn(
                "col-start-1 row-start-1 whitespace-nowrap",
                opt.value === user.role ? "visible" : "invisible"
              )}
            >
              {opt.label}
            </span>
          ))}
        </span>
        <ChevronDown
          className="ml-auto size-3.5 shrink-0 text-muted"
          aria-hidden
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={`Đổi vai trò cho ${user.fullName || user.username}`}
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className="fixed z-50 w-72 rounded-2xl border border-border bg-surface-overlay p-1 shadow-popover"
          >
            <div className="flex flex-col gap-1">
              {ROLE_CHOICES.map((opt) => {
                const isSelected = opt.value === user.role;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setOpen(false);
                      if (!isSelected) {
                        onChangeRole(user, opt.value);
                      }
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left outline-hidden transition-colors hover:bg-item-hover focus-visible:bg-item-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-xs text-muted text-pretty">
                        {opt.description}
                      </p>
                    </div>
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                      {isSelected && (
                        <Check className="size-4 text-primary" aria-hidden />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function menuElWidth(el) {
  return el.offsetWidth || 288;
}

export default function ManageUsersPage() {
  const { user: currentUser } = useAuth();
  const searchInputRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [roleFilter, setRoleFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllUsersApi();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách thành viên phòng Lab."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const countsByRole = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    const base = users.filter((u) => {
      if (!cleanQuery) return true;
      const hay = `${u.fullName || ""} ${u.username || ""}`.toLocaleLowerCase(
        "vi"
      );
      return hay.includes(cleanQuery);
    });

    return {
      ALL: base.length,
      MANAGER: base.filter((u) => u.role === "MANAGER").length,
      MEMBER: base.filter((u) => u.role === "MEMBER").length,
    };
  }, [users, keyword]);

  const filteredUsers = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!cleanQuery) return true;
      const hay = `${u.fullName || ""} ${u.username || ""}`.toLocaleLowerCase(
        "vi"
      );
      return hay.includes(cleanQuery);
    });
  }, [users, roleFilter, keyword]);

  useEffect(() => {
    setCurrentPage(1);
  }, [roleFilter, keyword, pageSize]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const handleChangeRole = async (targetUser, nextRole, isUndo = false) => {
    const previousRole = targetUser.role;
    setUpdatingRoleId(targetUser.id);
    setFeedbackBanner(null);

    try {
      const updated = await updateUserRoleApi(targetUser.id, {
        role: nextRole,
      });
      setUsers((prev) =>
        prev.map((item) => (item.id === targetUser.id ? updated : item))
      );

      setFeedbackBanner({
        tone: "info",
        title: isUndo ? "Đã hoàn tác vai trò" : "Đã cập nhật vai trò",
        description: `${targetUser.fullName || targetUser.username} hiện giữ vai trò ${getRoleLabel(
          nextRole
        )}.`,
        undoAction: isUndo
          ? null
          : () => handleChangeRole(updated, previousRole, true),
      });
    } catch (err) {
      setFeedbackBanner({
        tone: "error",
        title: "Không thể đổi vai trò",
        description:
          err.response?.data?.message || "Vui lòng thử lại sau ít phút.",
      });
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteUserByIdApi(deleteTarget.id);
      setUsers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setFeedbackBanner({
        tone: "info",
        title: "Đã xóa tài khoản",
        description: `Tài khoản ${deleteTarget.fullName} (@${deleteTarget.username}) đã được xóa khỏi hệ thống.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          "Không thể xóa tài khoản này. Tài khoản có thể đang gắn với dữ liệu lượt đặt."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleCreated = (createdUser) => {
    setCreateOpen(false);
    setUsers((prev) => [createdUser, ...prev]);
    setFeedbackBanner({
      tone: "info",
      title: "Đã tạo tài khoản mới",
      description: `${createdUser.fullName} (@${createdUser.username}) đã được thêm với vai trò ${getRoleLabel(
        createdUser.role
      )}.`,
    });
  };

  const hasKeyword = keyword.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Thanh công cụ */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="sm:hidden">
            <label htmlFor="manage-users-mobile-role" className="sr-only">
              Lọc theo vai trò
            </label>
            <select
              id="manage-users-mobile-role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 w-fit rounded-xl border border-border-strong bg-surface px-3 text-sm font-medium text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
            >
              {ROLE_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  Vai trò: {tab.label} ({countsByRole[tab.value] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div
            role="tablist"
            aria-label="Lọc theo vai trò thành viên"
            className="hidden sm:flex sm:items-center sm:gap-1"
          >
            {ROLE_TABS.map((tab) => {
              const isSelected = roleFilter === tab.value;
              const count = countsByRole[tab.value] ?? 0;

              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setRoleFilter(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium outline-hidden transition-colors",
                    isSelected
                      ? "border-transparent bg-tab-selected text-foreground"
                      : "border-transparent text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="text-xs font-normal tabular-nums text-foreground/70">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-initial">
            <Search
              className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-4 text-muted"
              aria-hidden
            />
            <input
              ref={searchInputRef}
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm họ tên hoặc username..."
              aria-label="Tìm kiếm thành viên"
              className="h-10 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-10 text-base text-foreground outline-hidden transition-colors placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:text-sm [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
            />
            {keyword && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => {
                  setKeyword("");
                  searchInputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-1 my-auto flex size-8 items-center justify-center rounded-lg text-muted outline-hidden hover:bg-foreground/5 hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <Button
            variant="primary"
            icon={UserPlus}
            onClick={() => setCreateOpen(true)}
            className="h-10 shrink-0"
          >
            Tạo tài khoản
          </Button>
        </div>
      </div>

      {feedbackBanner && (
        <Banner
          tone={feedbackBanner.tone}
          title={feedbackBanner.title}
          description={feedbackBanner.description}
          onDismiss={
            feedbackBanner.tone !== "error"
              ? () => setFeedbackBanner(null)
              : undefined
          }
          action={
            feedbackBanner.undoAction ? (
              <Button
                variant="outline"
                onClick={feedbackBanner.undoAction}
                className="min-h-8 h-8 px-2.5 text-xs"
              >
                Hoàn tác
              </Button>
            ) : null
          }
        />
      )}

      {error && (
        <Banner
          tone="error"
          title="Không tải được danh sách thành viên"
          description={error}
          action={
            <Button
              variant="outline"
              onClick={fetchUsers}
              className="min-h-9 h-9 px-3 text-xs"
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* Bảng thành viên & phân quyền (không cột Trạng thái thừa theo members.md) */}
      <div className="@container overflow-hidden rounded-2xl border border-border-strong bg-surface">
        {loading ? (
          <div className="divide-y divide-border p-5 space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 pt-4 first:pt-0"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="size-9 rounded-full bg-foreground/10" />
                  <div className="space-y-2">
                    <div className="h-4 w-44 rounded bg-foreground/10" />
                    <div className="h-3 w-28 rounded bg-foreground/6" />
                  </div>
                </div>
                <div className="h-8 w-36 rounded-lg bg-foreground/8" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
              aria-hidden
            >
              <Users className="size-6" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {hasKeyword || roleFilter !== "ALL"
                ? "Không tìm thấy thành viên phù hợp"
                : "Chưa có thành viên nào"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted text-pretty">
              {hasKeyword || roleFilter !== "ALL"
                ? "Thử thay đổi từ khóa hoặc chọn lại bộ lọc vai trò."
                : "Bấm Tạo tài khoản để cấp quyền truy cập cho thành viên đầu tiên."}
            </p>
            {(hasKeyword || roleFilter !== "ALL") && (
              <Button
                variant="outline"
                onClick={() => {
                  setKeyword("");
                  setRoleFilter("ALL");
                }}
                className="mt-5"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted">
                    <th className="px-4 py-3">Thành viên</th>
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Vai trò
                    </th>
                    <th className="w-12 px-4 py-3 text-right">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {paginatedUsers.map((u) => {
                    const isSelf =
                      Boolean(currentUser) && Number(u.id) === Number(currentUser.id);

                    return (
                      <tr
                        key={u.id}
                        className="transition-colors hover:bg-surface-hover"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar
                              seed={u.id || u.username}
                              name={u.fullName}
                              username={u.username}
                              className="size-9 text-xs"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                  {u.fullName || u.username}
                                </span>
                                {isSelf && (
                                  <span className="rounded-md bg-background px-1.5 py-0.5 text-xs font-medium text-muted">
                                    Bạn
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate font-mono text-xs text-muted">
                                @{u.username}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-2 py-3.5">
                          <InlineRoleSelect
                            user={u}
                            isSelf={isSelf}
                            isUpdating={updatingRoleId === u.id}
                            onChangeRole={(target, nextRole) =>
                              handleChangeRole(target, nextRole, false)
                            }
                          />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          {!isSelf && (
                            <ActionMenu
                              triggerLabel={`Thao tác cho ${
                                u.fullName || u.username
                              }`}
                              items={[
                                {
                                  key: "bookings",
                                  label: "Xem lượt đặt của thành viên",
                                  icon: ClipboardList,
                                  to: `/manage/bookings?userId=${u.id}`,
                                },
                                {
                                  key: "delete",
                                  label: "Xóa tài khoản",
                                  icon: Trash2,
                                  danger: true,
                                  dividerBefore: true,
                                  onClick: () => {
                                    setDeleteError("");
                                    setDeleteTarget(u);
                                  },
                                },
                              ]}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Dưới sm (Mobile 375px): mỗi hàng 2 tầng gọn gàng */}
            <div className="divide-y divide-border sm:hidden">
              {paginatedUsers.map((u) => {
                const isSelf =
                  Boolean(currentUser) && Number(u.id) === Number(currentUser.id);

                return (
                  <div key={u.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          seed={u.id || u.username}
                          name={u.fullName}
                          username={u.username}
                          className="size-9 text-xs"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">
                              {u.fullName || u.username}
                            </span>
                            {isSelf && (
                              <span className="rounded-md bg-background px-1.5 py-0.5 text-xs font-medium text-muted">
                                Bạn
                              </span>
                            )}
                          </div>
                          <p className="truncate font-mono text-xs text-muted">
                            @{u.username}
                          </p>
                        </div>
                      </div>

                      {!isSelf && (
                        <ActionMenu
                          triggerLabel={`Thao tác cho ${
                            u.fullName || u.username
                          }`}
                          items={[
                            {
                              key: "bookings",
                              label: "Xem lượt đặt của thành viên",
                              icon: ClipboardList,
                              to: `/manage/bookings?userId=${u.id}`,
                            },
                            {
                              key: "delete",
                              label: "Xóa tài khoản",
                              icon: Trash2,
                              danger: true,
                              dividerBefore: true,
                              onClick: () => {
                                setDeleteError("");
                                setDeleteTarget(u);
                              },
                            },
                          ]}
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-xs text-muted">Vai trò</span>
                      <InlineRoleSelect
                        user={u}
                        isSelf={isSelf}
                        isUpdating={updatingRoleId === u.id}
                        onChangeRole={(target, nextRole) =>
                          handleChangeRole(target, nextRole, false)
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              totalItems={filteredUsers.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="thành viên"
            />
          </>
        )}
      </div>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        tone="danger"
        title="Xóa tài khoản?"
        targetName={
          deleteTarget
            ? `${deleteTarget.fullName} (@${deleteTarget.username})`
            : ""
        }
        description="sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể đăng nhập lại."
        confirmLabel="Xóa tài khoản"
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError("");
          }
        }}
      />
    </div>
  );
}
