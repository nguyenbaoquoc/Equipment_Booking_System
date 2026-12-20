import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarRange,
  ClipboardList,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  deleteEquipmentByIdApi,
  getAllEquipmentsApi,
  updateEquipmentStatusApi,
} from "../services/equipmentService";
import EquipmentStatusBadge from "../components/equipment/EquipmentStatusBadge";
import EquipmentFormDrawer from "../components/equipment/EquipmentFormDrawer";
import ActionMenu from "../components/common/ActionMenu";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Pagination from "../components/common/Pagination";
import { cn } from "../utils/cn";

const STATUS_TABS = [
  { value: "ALL", label: "Tất cả" },
  { value: "AVAILABLE", label: "Sẵn sàng" },
  { value: "UNAVAILABLE", label: "Ngừng nhận đặt" },
];

export default function ManageEquipmentsPage() {
  const searchInputRef = useRef(null);

  const [equipments, setEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Thông báo kết quả & cảnh báo từ Backend khi ngừng nhận đặt thiết bị
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  // Ngăn kéo Thêm / Sửa thiết bị
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);

  // Hộp xác nhận xóa thiết bị
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchEquipments = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllEquipmentsApi();
      setEquipments(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách thiết bị quản trị."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  const distinctLocations = useMemo(() => {
    const set = new Set();
    for (const eq of equipments) {
      const loc = (eq.location || "").trim();
      if (loc) set.add(loc);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [equipments]);

  const countsByStatus = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    const base = equipments.filter((eq) => {
      if (!cleanQuery) return true;
      const hay = `${eq.equipmentCode || ""} ${eq.name || ""} ${
        eq.location || ""
      } ${eq.description || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });

    return {
      ALL: base.length,
      AVAILABLE: base.filter((eq) => eq.status === "AVAILABLE").length,
      UNAVAILABLE: base.filter((eq) => eq.status === "UNAVAILABLE").length,
    };
  }, [equipments, keyword]);

  const filteredEquipments = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    return equipments.filter((eq) => {
      if (statusFilter !== "ALL" && eq.status !== statusFilter) return false;
      if (!cleanQuery) return true;
      const hay = `${eq.equipmentCode || ""} ${eq.name || ""} ${
        eq.location || ""
      } ${eq.description || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });
  }, [equipments, statusFilter, keyword]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, keyword, pageSize]);

  const paginatedEquipments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEquipments.slice(start, start + pageSize);
  }, [filteredEquipments, currentPage, pageSize]);

  const handleToggleStatus = async (eq) => {
    const nextStatus =
      eq.status === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE";
    setTogglingId(eq.id);
    setFeedbackBanner(null);

    try {
      const res = await updateEquipmentStatusApi(eq.id, { status: nextStatus });
      const updated = res.result;
      setEquipments((prev) =>
        prev.map((item) => (item.id === eq.id ? updated : item))
      );

      const serverMsg = res.message || "";
      const hasWarning = serverMsg.toLowerCase().includes("cảnh báo");
      setFeedbackBanner({
        tone: hasWarning ? "warning" : "info",
        title: hasWarning
          ? `Đã tạm ngừng nhận đặt cho ${eq.equipmentCode}`
          : `Đã cập nhật trạng thái ${eq.equipmentCode}`,
        description:
          serverMsg ||
          (nextStatus === "AVAILABLE"
            ? "Thiết bị đã mở lại nhận đặt lịch."
            : "Thiết bị đã ngừng nhận đặt lịch mới."),
        affectedEquipmentId: hasWarning ? eq.id : null,
      });
    } catch (err) {
      setFeedbackBanner({
        tone: "error",
        title: "Không thể đổi trạng thái thiết bị",
        description:
          err.response?.data?.message ||
          "Vui lòng thử lại sau ít phút.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteEquipmentByIdApi(deleteTarget.id);
      setEquipments((prev) =>
        prev.filter((item) => item.id !== deleteTarget.id)
      );
      setFeedbackBanner({
        tone: "info",
        title: "Đã xóa thiết bị",
        description: `Thiết bị ${deleteTarget.equipmentCode} (${deleteTarget.name}) đã được xóa khỏi hệ thống.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          "Không thể xóa thiết bị này. Thiết bị có thể đang gắn với dữ liệu lượt đặt."
      );
    } finally {
      setDeleting(false);
    }
  };

  const openCreateDrawer = () => {
    setEditingEquipment(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (eq) => {
    setEditingEquipment(eq);
    setDrawerOpen(true);
  };

  const handleSaved = (savedEquipment, mode) => {
    setDrawerOpen(false);
    setEditingEquipment(null);

    if (mode === "create") {
      setEquipments((prev) => [savedEquipment, ...prev]);
      setFeedbackBanner({
        tone: "info",
        title: "Đã thêm thiết bị mới",
        description: `${savedEquipment.equipmentCode} · ${savedEquipment.name} đã sẵn sàng nhận đặt lịch.`,
      });
    } else {
      setEquipments((prev) =>
        prev.map((item) =>
          item.id === savedEquipment.id ? savedEquipment : item
        )
      );
      setFeedbackBanner({
        tone: "info",
        title: "Đã lưu thay đổi thiết bị",
        description: `Thông tin ${savedEquipment.equipmentCode} đã được cập nhật.`,
      });
    }
  };

  const hasKeyword = keyword.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Thanh công cụ */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="sm:hidden">
            <label htmlFor="manage-eq-mobile-status" className="sr-only">
              Lọc theo trạng thái thiết bị
            </label>
            <select
              id="manage-eq-mobile-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 w-fit rounded-xl border border-border-strong bg-surface px-3 text-sm font-medium text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
            >
              {STATUS_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  Trạng thái: {tab.label} ({countsByStatus[tab.value] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div
            role="tablist"
            aria-label="Lọc theo trạng thái thiết bị"
            className="hidden sm:flex sm:items-center sm:gap-1"
          >
            {STATUS_TABS.map((tab) => {
              const isSelected = statusFilter === tab.value;
              const count = countsByStatus[tab.value] ?? 0;

              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setStatusFilter(tab.value)}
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
              placeholder="Tìm mã máy, tên, vị trí..."
              aria-label="Tìm kiếm thiết bị"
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
            icon={Plus}
            onClick={openCreateDrawer}
            className="h-10 shrink-0"
          >
            Thêm thiết bị
          </Button>
        </div>
      </div>

      {/* Banner phản hồi / cảnh báo ca đặt tương lai */}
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
            feedbackBanner.affectedEquipmentId ? (
              <Link
                to={`/manage/bookings?equipmentId=${feedbackBanner.affectedEquipmentId}&status=CONFIRMED`}
                className="inline-flex h-9 shrink-0 items-center rounded-xl border border-amber-300 bg-surface px-3 text-xs font-medium text-amber-900 outline-hidden transition-colors hover:bg-amber-100"
              >
                Xem lượt đặt bị ảnh hưởng
              </Link>
            ) : null
          }
        />
      )}

      {error && (
        <Banner
          tone="error"
          title="Không tải được danh sách thiết bị"
          description={error}
          action={
            <Button
              variant="outline"
              onClick={fetchEquipments}
              className="min-h-9 h-9 px-3 text-xs"
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* Bảng quản lý thiết bị */}
      <div className="@container overflow-hidden rounded-2xl border border-border-strong bg-surface">
        {loading ? (
          <div className="divide-y divide-border p-5 space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 pt-4 first:pt-0"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-56 rounded bg-foreground/10" />
                  <div className="h-3.5 w-80 max-w-full rounded bg-foreground/6" />
                </div>
                <div className="h-8 w-28 rounded-lg bg-foreground/8" />
              </div>
            ))}
          </div>
        ) : filteredEquipments.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
              aria-hidden
            >
              <Wrench className="size-6" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {hasKeyword || statusFilter !== "ALL"
                ? "Không tìm thấy thiết bị phù hợp"
                : "Chưa có thiết bị nào trong phòng Lab"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted text-pretty">
              {hasKeyword || statusFilter !== "ALL"
                ? "Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                : "Bấm Thêm thiết bị để đưa máy móc đầu tiên vào danh mục."}
            </p>
            {hasKeyword || statusFilter !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setKeyword("");
                  setStatusFilter("ALL");
                }}
                className="mt-5"
              >
                Xóa bộ lọc
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={Plus}
                onClick={openCreateDrawer}
                className="mt-5"
              >
                Thêm thiết bị
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted">
                    <th className="w-px whitespace-nowrap px-4 py-3">Mã máy</th>
                    <th className="px-4 py-3">Thiết bị</th>
                    <th className="hidden @4xl:table-cell px-4 py-3">
                      Vị trí phòng Lab
                    </th>
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Trạng thái
                    </th>
                    <th className="w-px whitespace-nowrap px-4 py-3 text-right">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {paginatedEquipments.map((eq) => {
                    const isAvailable = eq.status === "AVAILABLE";
                    const isToggling = togglingId === eq.id;

                    return (
                      <tr
                        key={eq.id}
                        className="transition-colors hover:bg-surface-hover"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-muted">
                          {eq.equipmentCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/equipments/${eq.id}`}
                            className="font-medium text-foreground outline-hidden hover:text-primary"
                          >
                            {eq.name}
                          </Link>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                            {eq.description && eq.description.trim()
                              ? eq.description
                              : "—"}
                          </p>
                        </td>
                        <td className="hidden @4xl:table-cell px-4 py-3.5 text-sm text-foreground/80">
                          {eq.location || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <EquipmentStatusBadge status={eq.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              isLoading={isToggling}
                              onClick={() => handleToggleStatus(eq)}
                              className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                            >
                              {isAvailable ? "Ngừng đặt" : "Mở nhận đặt"}
                            </Button>

                            <ActionMenu
                              triggerLabel={`Thao tác cho ${eq.name}`}
                              items={[
                                {
                                  key: "calendar",
                                  label: "Xem lịch tuần",
                                  icon: CalendarRange,
                                  to: `/equipments/${eq.id}`,
                                },
                                {
                                  key: "edit",
                                  label: "Chỉnh sửa thông tin",
                                  icon: Pencil,
                                  onClick: () => openEditDrawer(eq),
                                },
                                {
                                  key: "bookings",
                                  label: "Xem lượt đặt của máy",
                                  icon: ClipboardList,
                                  to: `/manage/bookings?equipmentId=${eq.id}`,
                                },
                                {
                                  key: "delete",
                                  label: "Xóa thiết bị",
                                  icon: Trash2,
                                  danger: true,
                                  dividerBefore: true,
                                  onClick: () => {
                                    setDeleteError("");
                                    setDeleteTarget(eq);
                                  },
                                },
                              ]}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Dưới sm (Mobile 375px): danh sách dòng gọn */}
            <div className="divide-y divide-border sm:hidden">
              {paginatedEquipments.map((eq) => {
                const isAvailable = eq.status === "AVAILABLE";
                const isToggling = togglingId === eq.id;

                return (
                  <div key={eq.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-muted">
                        {eq.equipmentCode}
                      </span>
                      <EquipmentStatusBadge status={eq.status} />
                    </div>

                    <div>
                      <Link
                        to={`/equipments/${eq.id}`}
                        className="text-sm font-semibold text-foreground outline-hidden hover:text-primary"
                      >
                        {eq.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {eq.location || "—"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Button
                        variant="outline"
                        isLoading={isToggling}
                        onClick={() => handleToggleStatus(eq)}
                        className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                      >
                        {isAvailable ? "Ngừng đặt" : "Mở nhận đặt"}
                      </Button>

                      <ActionMenu
                        triggerLabel={`Thao tác cho ${eq.name}`}
                        items={[
                          {
                            key: "calendar",
                            label: "Xem lịch tuần",
                            icon: CalendarRange,
                            to: `/equipments/${eq.id}`,
                          },
                          {
                            key: "edit",
                            label: "Chỉnh sửa thông tin",
                            icon: Pencil,
                            onClick: () => openEditDrawer(eq),
                          },
                          {
                            key: "bookings",
                            label: "Xem lượt đặt của máy",
                            icon: ClipboardList,
                            to: `/manage/bookings?equipmentId=${eq.id}`,
                          },
                          {
                            key: "delete",
                            label: "Xóa thiết bị",
                            icon: Trash2,
                            danger: true,
                            dividerBefore: true,
                            onClick: () => {
                              setDeleteError("");
                              setDeleteTarget(eq);
                            },
                          },
                        ]}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              totalItems={filteredEquipments.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="thiết bị"
            />
          </>
        )}
      </div>

      {/* Ngăn kéo Thêm / Sửa thiết bị */}
      <EquipmentFormDrawer
        open={drawerOpen}
        equipment={editingEquipment}
        existingLocations={distinctLocations}
        onClose={() => {
          setDrawerOpen(false);
          setEditingEquipment(null);
        }}
        onSaved={handleSaved}
      />

      {/* Hộp xác nhận xóa thiết bị */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        tone="danger"
        title="Xóa thiết bị?"
        targetName={
          deleteTarget
            ? `${deleteTarget.name} (${deleteTarget.equipmentCode})`
            : ""
        }
        description="sẽ bị xóa vĩnh viễn khỏi danh mục phòng thí nghiệm."
        confirmLabel="Xóa thiết bị"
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
