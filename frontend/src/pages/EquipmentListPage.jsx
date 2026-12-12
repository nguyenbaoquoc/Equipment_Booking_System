import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  CalendarRange,
  Cpu,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
  Wrench,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getAllEquipmentsApi } from "../services/equipmentService";
import EquipmentStatusBadge from "../components/equipment/EquipmentStatusBadge";
import QuickBookDrawer from "../components/booking/QuickBookDrawer";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import HorizontalScrollStrip from "../components/common/HorizontalScrollStrip";
import { cn } from "../utils/cn";

const STATUS_TABS = [
  { value: "ALL", label: "Tất cả" },
  { value: "AVAILABLE", label: "Sẵn sàng" },
  { value: "UNAVAILABLE", label: "Ngừng nhận đặt" },
];

export default function EquipmentListPage() {
  const { isManager } = useAuth();
  const searchInputRef = useRef(null);

  const [equipments, setEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");

  // Thiết bị đang mở ngăn kéo Đặt lịch nhanh
  const [quickBookTarget, setQuickBookTarget] = useState(null);

  const fetchEquipments = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllEquipmentsApi();
      setEquipments(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh mục thiết bị. Vui lòng kiểm tra kết nối máy chủ."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  // Trích xuất danh sách các vị trí phòng Lab duy nhất từ dữ liệu thật
  const distinctLocations = useMemo(() => {
    const locSet = new Set();
    for (const item of equipments) {
      const loc = (item.location || "").trim();
      if (loc) locSet.add(loc);
    }
    return Array.from(locSet).sort((a, b) => a.localeCompare(b, "vi"));
  }, [equipments]);

  // Số đếm theo từng trạng thái (sau khi áp từ khóa và vị trí để con số phản ánh đúng ngữ cảnh)
  const countsByStatus = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    const matchingBase = equipments.filter((eq) => {
      const matchLocation =
        locationFilter === "ALL" || (eq.location || "").trim() === locationFilter;
      if (!matchLocation) return false;

      if (!cleanQuery) return true;
      const hay = `${eq.equipmentCode || ""} ${eq.name || ""} ${
        eq.location || ""
      } ${eq.description || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });

    return {
      ALL: matchingBase.length,
      AVAILABLE: matchingBase.filter((eq) => eq.status === "AVAILABLE").length,
      UNAVAILABLE: matchingBase.filter((eq) => eq.status === "UNAVAILABLE")
        .length,
    };
  }, [equipments, keyword, locationFilter]);

  // Danh sách sau khi lọc đủ 3 tầng (từ khóa + trạng thái + vị trí phòng Lab)
  const filteredEquipments = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");

    return equipments.filter((eq) => {
      if (statusFilter !== "ALL" && eq.status !== statusFilter) {
        return false;
      }
      if (
        locationFilter !== "ALL" &&
        (eq.location || "").trim() !== locationFilter
      ) {
        return false;
      }
      if (!cleanQuery) return true;

      const hay = `${eq.equipmentCode || ""} ${eq.name || ""} ${
        eq.location || ""
      } ${eq.description || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });
  }, [equipments, statusFilter, locationFilter, keyword]);

  const hasActiveFilter =
    statusFilter !== "ALL" ||
    locationFilter !== "ALL" ||
    keyword.trim().length > 0;

  const resetAllFilters = () => {
    setKeyword("");
    setStatusFilter("ALL");
    setLocationFilter("ALL");
  };

  return (
    <div className="space-y-4">
      {/* Thanh công cụ đầu trang: Tab trạng thái + Tìm kiếm + Đổi chế độ xem Lưới/Bảng */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Cụm trái: Tab lọc trạng thái (dưới sm dùng select có nhãn "Trạng thái:") */}
        <div className="flex items-center gap-2">
          <div className="sm:hidden">
            <label htmlFor="mobile-status-select" className="sr-only">
              Lọc theo trạng thái
            </label>
            <select
              id="mobile-status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm font-medium text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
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

        {/* Cụm phải: Ô tìm kiếm + Chuyển cách xem Segmented + Lối tắt Quản lý */}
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
              placeholder="Tìm tên, mã thiết bị, vị trí..."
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

          {/* Segmented chuyển chế độ Lưới | Bảng theo đúng công thức small-controls.md */}
          <div
            role="radiogroup"
            aria-label="Chế độ hiển thị danh mục"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-foreground/5 p-1 shadow-(--shadow-segment-track)"
          >
            <button
              type="button"
              role="radio"
              aria-checked={viewMode === "grid"}
              aria-label="Xem dạng lưới thẻ"
              title="Xem dạng lưới thẻ"
              onClick={() => setViewMode("grid")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium outline-hidden transition-[color,background-color,box-shadow] duration-150",
                viewMode === "grid"
                  ? "bg-surface text-foreground shadow-(--shadow-segment-thumb)"
                  : "text-foreground/60 hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-3.5 shrink-0" aria-hidden />
              <span className="hidden sm:inline">Lưới</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={viewMode === "table"}
              aria-label="Xem dạng bảng"
              title="Xem dạng bảng"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium outline-hidden transition-[color,background-color,box-shadow] duration-150",
                viewMode === "table"
                  ? "bg-surface text-foreground shadow-(--shadow-segment-thumb)"
                  : "text-foreground/60 hover:text-foreground"
              )}
            >
              <List className="size-3.5 shrink-0" aria-hidden />
              <span className="hidden sm:inline">Bảng</span>
            </button>
          </div>

          {isManager && (
            <Link
              to="/manage/equipments"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
            >
              <Wrench className="size-4 shrink-0" aria-hidden />
              <span className="hidden xl:inline">Quản lý thiết bị</span>
            </Link>
          )}
        </div>
      </div>

      {/* Hàng Chip lọc nhanh theo Vị trí phòng Lab (không bao giờ flex-wrap ở màn hẹp) */}
      {distinctLocations.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <HorizontalScrollStrip
            selectedKey={locationFilter}
            showSlider={false}
            showArrows={true}
            className="min-w-0 flex-1"
            contentClassName="flex items-center gap-2"
          >
            <button
              type="button"
              data-selected={locationFilter === "ALL" ? "true" : undefined}
              aria-pressed={locationFilter === "ALL"}
              onClick={() => setLocationFilter("ALL")}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-medium outline-hidden transition-colors",
                locationFilter === "ALL"
                  ? "bg-primary text-primary-foreground"
                  : "bg-foreground/5 text-foreground/70 hover:bg-foreground/10 hover:text-foreground"
              )}
            >
              Tất cả vị trí
            </button>

            {distinctLocations.map((loc) => {
              const isActive = locationFilter === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  data-selected={isActive ? "true" : undefined}
                  aria-pressed={isActive}
                  title={loc}
                  onClick={() =>
                    setLocationFilter((prev) => (prev === loc ? "ALL" : loc))
                  }
                  className={cn(
                    "inline-flex h-8 max-w-52 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium outline-hidden transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-foreground/5 text-foreground/70 hover:bg-foreground/10 hover:text-foreground"
                  )}
                >
                  <MapPin className="size-3 shrink-0" aria-hidden />
                  <span className="truncate">{loc}</span>
                </button>
              );
            })}
          </HorizontalScrollStrip>

          {(locationFilter !== "ALL" || statusFilter !== "ALL") && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              Xóa lọc
            </button>
          )}
        </div>
      )}

      {/* Trạng thái 1: Lỗi tải API */}
      {error && (
        <Banner
          tone="error"
          title="Không tải được danh mục thiết bị"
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

      {/* Trạng thái 2: Đang tải (6 khung chờ Skeleton đúng kích thước Card) */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-border-strong bg-surface p-5 animate-pulse"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="h-5 w-24 rounded-md bg-foreground/8" />
                  <div className="h-5 w-20 rounded-full bg-foreground/8" />
                </div>
                <div className="mt-4 h-5 w-4/5 rounded-md bg-foreground/10" />
                <div className="mt-2.5 h-4 w-3/5 rounded-md bg-foreground/8" />
                <div className="mt-4 space-y-2">
                  <div className="h-3.5 w-full rounded-md bg-foreground/6" />
                  <div className="h-3.5 w-2/3 rounded-md bg-foreground/6" />
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
                <div className="h-8 w-24 rounded-lg bg-foreground/8" />
                <div className="h-9 w-28 rounded-xl bg-foreground/10" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredEquipments.length === 0 ? (
        /* Trạng thái 3: Danh sách rỗng */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border-strong bg-surface px-6 py-14 text-center">
          <span
            className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
            aria-hidden
          >
            <Cpu className="size-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-foreground">
            {hasActiveFilter
              ? "Không tìm thấy thiết bị phù hợp"
              : "Phòng Lab chưa có thiết bị nào"}
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted text-pretty">
            {hasActiveFilter
              ? "Thử thay đổi từ khóa tìm kiếm hoặc gỡ bỏ bộ lọc trạng thái, vị trí hiện tại."
              : "Danh sách thiết bị sẽ xuất hiện tại đây ngay khi Quản lý phòng Lab cập nhật lên hệ thống."}
          </p>
          {hasActiveFilter && (
            <Button
              variant="outline"
              icon={RotateCcw}
              onClick={resetAllFilters}
              className="mt-5"
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* Trạng thái 4A: Chế độ Lưới Technical Spec Card */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredEquipments.map((eq) => {
            const isAvailable = eq.status === "AVAILABLE";

            return (
              <article
                key={eq.id}
                className="flex flex-col justify-between rounded-2xl border border-border-strong bg-surface p-5 transition-colors hover:border-foreground/20"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs font-medium text-muted">
                      {eq.equipmentCode}
                    </span>
                    <EquipmentStatusBadge status={eq.status} />
                  </div>

                  <h2 className="mt-3 text-base font-semibold leading-snug text-foreground">
                    <Link
                      to={`/equipments/${eq.id}`}
                      className="outline-hidden hover:text-primary"
                    >
                      {eq.name}
                    </Link>
                  </h2>

                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground/75">
                    <MapPin className="size-3.5 shrink-0 text-muted" aria-hidden />
                    <span className="truncate">{eq.location || "—"}</span>
                  </p>

                  <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted text-pretty">
                    {eq.description && eq.description.trim()
                      ? eq.description
                      : "Chưa có mô tả thông số kỹ thuật chi tiết."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3.5">
                  <Link
                    to={`/equipments/${eq.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
                  >
                    <CalendarRange className="size-3.5 shrink-0" aria-hidden />
                    <span>Lịch tuần</span>
                  </Link>

                  {isAvailable ? (
                    <Button
                      variant="outline"
                      icon={CalendarPlus}
                      onClick={() => setQuickBookTarget(eq)}
                      className="min-h-9 h-9 rounded-lg px-3 text-xs"
                    >
                      Đặt nhanh
                    </Button>
                  ) : (
                    <span className="text-xs text-muted">Tạm khóa đặt mới</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Trạng thái 4B: Chế độ Bảng dữ liệu (dưới sm tự chuyển thành danh sách dòng không tràn ngang) */
        <div className="overflow-hidden rounded-2xl border border-border-strong bg-surface">
          {/* Màn rộng từ sm trở lên: Bảng chuẩn */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-xs font-medium text-muted">
                  <th className="w-px whitespace-nowrap px-4 py-3">Mã máy</th>
                  <th className="px-4 py-3">Tên thiết bị</th>
                  <th className="px-4 py-3">Vị trí phòng Lab</th>
                  <th className="w-px whitespace-nowrap px-4 py-3">
                    Trạng thái
                  </th>
                  <th className="w-px whitespace-nowrap px-4 py-3 text-right">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filteredEquipments.map((eq) => {
                  const isAvailable = eq.status === "AVAILABLE";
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
                        {eq.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                            {eq.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-foreground/80">
                        {eq.location || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EquipmentStatusBadge status={eq.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            to={`/equipments/${eq.id}`}
                            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-muted outline-hidden transition-colors hover:bg-foreground/8 hover:text-foreground"
                          >
                            Lịch tuần
                          </Link>
                          {isAvailable && (
                            <Button
                              variant="outline"
                              onClick={() => setQuickBookTarget(eq)}
                              className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                            >
                              Đặt nhanh
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Dưới sm (Mobile 375px): Danh sách dòng gọn, không bao giờ cuộn ngang */}
          <div className="divide-y divide-border sm:hidden">
            {filteredEquipments.map((eq) => {
              const isAvailable = eq.status === "AVAILABLE";
              return (
                <div key={eq.id} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-muted">
                      {eq.equipmentCode}
                    </span>
                    <EquipmentStatusBadge status={eq.status} />
                  </div>
                  <Link
                    to={`/equipments/${eq.id}`}
                    className="block text-sm font-semibold text-foreground outline-hidden hover:text-primary"
                  >
                    {eq.name}
                  </Link>
                  <p className="text-xs text-muted">{eq.location || "—"}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Link
                      to={`/equipments/${eq.id}`}
                      className="text-xs font-medium text-primary outline-hidden hover:underline"
                    >
                      Xem lịch tuần
                    </Link>
                    {isAvailable && (
                      <Button
                        variant="outline"
                        onClick={() => setQuickBookTarget(eq)}
                        className="min-h-8 h-8 rounded-lg px-3 text-xs"
                      >
                        Đặt nhanh
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chân bảng báo tổng số bản ghi */}
          <div className="border-t border-border px-4 py-3 text-xs tabular-nums text-muted">
            Hiển thị {filteredEquipments.length} thiết bị
          </div>
        </div>
      )}

      {/* Ngăn kéo Đặt lịch nhanh trượt từ phải */}
      <QuickBookDrawer
        equipment={quickBookTarget}
        open={Boolean(quickBookTarget)}
        onClose={() => setQuickBookTarget(null)}
      />
    </div>
  );
}
