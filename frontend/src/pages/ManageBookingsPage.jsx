import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardList, RefreshCw, Search, X } from "lucide-react";
import { getAllBookingsApi } from "../services/bookingService";
import { getAllEquipmentsApi } from "../services/equipmentService";
import { getAllUsersApi } from "../services/userService";
import BookingStatusBadge from "../components/booking/BookingStatusBadge";
import BookingDetailModal from "../components/booking/BookingDetailModal";
import CancelBookingModal from "../components/booking/CancelBookingModal";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import Pagination from "../components/common/Pagination";
import {
  canCancelBooking,
  formatDateVi,
  formatTimeRangeVi,
  parseLocalDateTime,
} from "../utils/bookingTime";
import { cn } from "../utils/cn";

const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export default function ManageBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  const equipmentIdParam = searchParams.get("equipmentId") || "";
  const userIdParam = searchParams.get("userId") || "";
  const statusParam = searchParams.get("status") || "";
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";

  const [equipments, setEquipments] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");

  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  // Nạp danh sách thiết bị & thành viên phục vụ ô lọc
  useEffect(() => {
    let active = true;
    Promise.all([getAllEquipmentsApi(), getAllUsersApi()])
      .then(([eqList, userList]) => {
        if (!active) return;
        setEquipments(eqList || []);
        setUsers(userList || []);
      })
      .catch(() => {
        // Không chặn trang nếu tải danh sách chọn lọc thất bại
      });
    return () => {
      active = false;
    };
  }, []);

  const invalidDateRange = Boolean(
    fromParam && toParam && fromParam > toParam
  );

  const fetchBookings = async () => {
    if (invalidDateRange) {
      setBookings([]);
      setLoading(false);
      setError("Khoảng ngày không hợp lệ: Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await getAllBookingsApi({
        equipmentId: equipmentIdParam ? Number(equipmentIdParam) : undefined,
        userId: userIdParam ? Number(userIdParam) : undefined,
        status: statusParam || undefined,
        from: fromParam ? `${fromParam}T00:00:00` : undefined,
        to: toParam ? `${toParam}T23:59:59` : undefined,
      });
      setBookings(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách toàn bộ lượt đặt phòng Lab."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [equipmentIdParam, userIdParam, statusParam, fromParam, toParam]);

  const updateFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, String(value));
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setKeyword("");
    setSearchParams({}, { replace: true });
  };

  const filteredBookings = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");

    return [...bookings]
      .filter((b) => {
        if (!cleanQuery) return true;
        const hay = `#${b.id} ${b.equipmentCode || ""} ${
          b.equipmentName || ""
        } ${b.userFullName || ""} ${b.username || ""} ${
          b.purpose || ""
        }`.toLocaleLowerCase("vi");
        return hay.includes(cleanQuery);
      })
      .sort(
        (a, b) =>
          parseLocalDateTime(b.startTime).getTime() -
          parseLocalDateTime(a.startTime).getTime()
      );
  }, [bookings, keyword]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    equipmentIdParam,
    userIdParam,
    statusParam,
    fromParam,
    toParam,
    keyword,
    pageSize,
  ]);

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage, pageSize]);

  // Các chip tóm tắt bộ lọc ẩn / dropdown đang áp dụng (small-controls.md)
  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (equipmentIdParam) {
      const eq = equipments.find(
        (item) => String(item.id) === String(equipmentIdParam)
      );
      chips.push({
        key: "equipmentId",
        label: eq
          ? `Thiết bị: ${eq.equipmentCode}`
          : `Thiết bị #${equipmentIdParam}`,
        onRemove: () => updateFilterParam("equipmentId", ""),
      });
    }
    if (userIdParam) {
      const u = users.find((item) => String(item.id) === String(userIdParam));
      chips.push({
        key: "userId",
        label: u
          ? `Thành viên: ${u.fullName || u.username}`
          : `Thành viên #${userIdParam}`,
        onRemove: () => updateFilterParam("userId", ""),
      });
    }
    if (fromParam) {
      chips.push({
        key: "from",
        label: `Từ ${formatDateVi(`${fromParam}T00:00:00`)}`,
        onRemove: () => updateFilterParam("from", ""),
      });
    }
    if (toParam) {
      chips.push({
        key: "to",
        label: `Đến ${formatDateVi(`${toParam}T00:00:00`)}`,
        onRemove: () => updateFilterParam("to", ""),
      });
    }
    return chips;
  }, [equipmentIdParam, userIdParam, fromParam, toParam, equipments, users]);

  const hasAnyFilter = Boolean(
    equipmentIdParam ||
      userIdParam ||
      statusParam ||
      fromParam ||
      toParam ||
      keyword.trim()
  );

  const handleCancelledSuccess = async (updated) => {
    setCancelTarget(null);
    setDetailTarget(null);
    setNoticeMessage(
      `Đã hủy ca đặt #${updated?.id || ""} và ghi nhận vào nhật ký hủy.`
    );
    await fetchBookings();
  };

  return (
    <div className="space-y-4">
      {/* Hàng 1: Tab trạng thái + Ô tìm kiếm nhanh + Làm mới */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="sm:hidden">
            <label htmlFor="manage-bookings-mobile-status" className="sr-only">
              Lọc theo trạng thái lượt đặt
            </label>
            <select
              id="manage-bookings-mobile-status"
              value={statusParam}
              onChange={(e) => updateFilterParam("status", e.target.value)}
              className="h-10 w-fit rounded-xl border border-border-strong bg-surface px-3 text-sm font-medium text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
            >
              {STATUS_TABS.map((tab) => (
                <option key={tab.value || "ALL"} value={tab.value}>
                  Trạng thái: {tab.label}
                </option>
              ))}
            </select>
          </div>

          <div
            role="tablist"
            aria-label="Lọc theo trạng thái lượt đặt"
            className="hidden sm:flex sm:items-center sm:gap-1"
          >
            {STATUS_TABS.map((tab) => {
              const isSelected = statusParam === tab.value;
              return (
                <button
                  key={tab.value || "ALL"}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => updateFilterParam("status", tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium outline-hidden transition-colors",
                    isSelected
                      ? "border-transparent bg-tab-selected text-foreground"
                      : "border-transparent text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
                  )}
                >
                  {tab.label}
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
              placeholder="Tìm mã ca, máy, thành viên..."
              aria-label="Tìm kiếm trong toàn bộ lượt đặt"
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
            variant="outline"
            icon={RefreshCw}
            isLoading={loading}
            onClick={fetchBookings}
            className="h-10 shrink-0"
          >
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Hàng 2: Bộ lọc chi tiết 4 tiêu chí (Thiết bị, Thành viên, Từ ngày, Đến ngày) */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border-strong bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label
            htmlFor="filter-equipment"
            className="block w-fit cursor-pointer text-xs font-medium text-muted"
          >
            Thiết bị
          </label>
          <select
            id="filter-equipment"
            value={equipmentIdParam}
            onChange={(e) => updateFilterParam("equipmentId", e.target.value)}
            className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
          >
            <option value="">Tất cả thiết bị</option>
            {equipments.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.equipmentCode} · {eq.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-user"
            className="block w-fit cursor-pointer text-xs font-medium text-muted"
          >
            Thành viên
          </label>
          <select
            id="filter-user"
            value={userIdParam}
            onChange={(e) => updateFilterParam("userId", e.target.value)}
            className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
          >
            <option value="">Tất cả thành viên</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} (@{u.username})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-from-date"
            className="block w-fit cursor-pointer text-xs font-medium text-muted"
          >
            Từ ngày
          </label>
          <input
            id="filter-from-date"
            type="date"
            value={fromParam}
            onChange={(e) => updateFilterParam("from", e.target.value)}
            className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base tabular-nums text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-to-date"
            className="block w-fit cursor-pointer text-xs font-medium text-muted"
          >
            Đến ngày
          </label>
          <input
            id="filter-to-date"
            type="date"
            value={toParam}
            onChange={(e) => updateFilterParam("to", e.target.value)}
            className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base tabular-nums text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
          />
        </div>
      </div>

      {/* Hàng tóm tắt lọc đang áp dụng (chỉ hiện các lọc không thấy từ tab/tìm kiếm) */}
      {(activeFilterChips.length > 0 || hasAnyFilter) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="tabular-nums text-muted">
            {filteredBookings.length} lượt đặt phù hợp
          </span>

          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              aria-label={`Bỏ lọc ${chip.label}`}
              onClick={chip.onRemove}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-border-strong bg-surface pr-2 pl-3 text-xs font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
            >
              <span>{chip.label}</span>
              <X className="size-3.5 text-muted" aria-hidden />
            </button>
          ))}

          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              Xóa lọc
            </button>
          )}
        </div>
      )}

      {noticeMessage && (
        <Banner
          tone="info"
          title="Cập nhật lượt đặt"
          description={noticeMessage}
          onDismiss={() => setNoticeMessage("")}
        />
      )}

      {error && (
        <Banner
          tone="error"
          title="Không tải được danh sách lượt đặt"
          description={error}
          action={
            !invalidDateRange ? (
              <Button
                variant="outline"
                onClick={fetchBookings}
                className="min-h-9 h-9 px-3 text-xs"
              >
                Thử lại
              </Button>
            ) : null
          }
        />
      )}

      {/* Bảng toàn bộ lượt đặt */}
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
                  <div className="h-3.5 w-72 max-w-full rounded bg-foreground/6" />
                </div>
                <div className="h-8 w-24 rounded-lg bg-foreground/8" />
              </div>
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
              aria-hidden
            >
              <ClipboardList className="size-6" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {hasAnyFilter
                ? "Không có lượt đặt nào khớp bộ lọc"
                : "Chưa có lượt đặt thiết bị nào"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted text-pretty">
              {hasAnyFilter
                ? "Thử nới lỏng khoảng ngày, đổi thiết bị hoặc xóa toàn bộ bộ lọc đang chọn."
                : "Các lượt đặt từ thành viên phòng Lab sẽ xuất hiện tại đây."}
            </p>
            {hasAnyFilter && (
              <Button
                variant="outline"
                onClick={resetAllFilters}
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
                    <th className="w-px whitespace-nowrap px-4 py-3">Mã ca</th>
                    <th className="px-4 py-3">Thiết bị</th>
                    <th className="px-4 py-3">Thành viên</th>
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Thời gian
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
                  {paginatedBookings.map((booking) => {
                    const cancellable = canCancelBooking(booking);

                    return (
                      <tr
                        key={booking.id}
                        className="transition-colors hover:bg-surface-hover"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono text-xs font-medium text-muted">
                          #{booking.id}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <Link
                            to={`/equipments/${booking.equipmentId}`}
                            className="font-medium text-foreground outline-hidden hover:text-primary"
                          >
                            {booking.equipmentName}
                          </Link>
                          <p className="mt-0.5 font-mono text-xs text-muted">
                            {booking.equipmentCode}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium text-foreground">
                            {booking.userFullName || booking.username}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted">
                            @{booking.username}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <p className="font-medium tabular-nums text-foreground">
                            {formatDateVi(booking.startTime)}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-muted">
                            {formatTimeRangeVi(
                              booking.startTime,
                              booking.endTime
                            )}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <BookingStatusBadge booking={booking} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              onClick={() => setDetailTarget(booking)}
                              className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                            >
                              Chi tiết
                            </Button>
                            {cancellable && (
                              <Button
                                variant="danger"
                                onClick={() => setCancelTarget(booking)}
                                className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                              >
                                Hủy ca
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

            {/* Dưới sm (Mobile 375px) */}
            <div className="divide-y divide-border sm:hidden">
              {paginatedBookings.map((booking) => {
                const cancellable = canCancelBooking(booking);

                return (
                  <div key={booking.id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold tabular-nums text-foreground">
                          {formatDateVi(booking.startTime)} ·{" "}
                          {formatTimeRangeVi(
                            booking.startTime,
                            booking.endTime
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          <span className="font-mono">#{booking.id}</span> ·{" "}
                          {booking.userFullName || booking.username}
                        </p>
                      </div>
                      <BookingStatusBadge booking={booking} />
                    </div>

                    <div>
                      <Link
                        to={`/equipments/${booking.equipmentId}`}
                        className="text-sm font-medium text-foreground outline-hidden hover:text-primary"
                      >
                        {booking.equipmentName}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-muted">
                        {booking.equipmentCode}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        variant="outline"
                        onClick={() => setDetailTarget(booking)}
                        className="min-h-9 h-9 rounded-lg px-3 text-xs"
                      >
                        Chi tiết
                      </Button>
                      {cancellable && (
                        <Button
                          variant="danger"
                          onClick={() => setCancelTarget(booking)}
                          className="min-h-9 h-9 rounded-lg px-3 text-xs"
                        >
                          Hủy ca
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              totalItems={filteredBookings.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="lượt đặt"
            />
          </>
        )}
      </div>

      <BookingDetailModal
        open={Boolean(detailTarget)}
        booking={detailTarget}
        onClose={() => setDetailTarget(null)}
        onRequestCancel={(target) => {
          setDetailTarget(null);
          setCancelTarget(target);
        }}
      />

      <CancelBookingModal
        open={Boolean(cancelTarget)}
        booking={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={handleCancelledSuccess}
      />
    </div>
  );
}
