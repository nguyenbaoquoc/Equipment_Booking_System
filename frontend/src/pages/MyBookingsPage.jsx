import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  CalendarPlus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { getMyBookingsApi } from "../services/bookingService";
import { getAllEquipmentsApi } from "../services/equipmentService";
import BookingStatusBadge from "../components/booking/BookingStatusBadge";
import BookingDetailModal from "../components/booking/BookingDetailModal";
import CancelBookingModal from "../components/booking/CancelBookingModal";
import MyBookingsScheduleBoard from "../components/booking/MyBookingsScheduleBoard";
import EquipmentInfoModal from "../components/equipment/EquipmentInfoModal";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import Pagination from "../components/common/Pagination";
import {
  canCancelBooking,
  classifyBookingPhase,
  formatDateTimeVi,
  formatDateVi,
  formatDurationVi,
  formatTimeRangeVi,
  parseLocalDateTime,
  toLocalDateKey,
  toLocalTimeKey,
} from "../utils/bookingTime";
import { cn } from "../utils/cn";

const BOOKING_TABS = [
  { value: "UPCOMING", label: "Sắp diễn ra" },
  { value: "ACTIVE_AND_PAST", label: "Đang diễn ra & Đã qua" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "ALL", label: "Tất cả" },
];

export default function MyBookingsPage() {
  const searchInputRef = useRef(null);

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [equipments, setEquipments] = useState([]);
  const [loadingEquipments, setLoadingEquipments] = useState(true);
  const [error, setError] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");

  const [activeTab, setActiveTab] = useState("UPCOMING");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [equipmentInfoTarget, setEquipmentInfoTarget] = useState(null);
  const [lastCancelledBooking, setLastCancelledBooking] = useState(null);

  const fetchMyBookings = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyBookingsApi();
      setBookings(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải danh sách lịch đặt của bạn."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchEquipments = async () => {
    setLoadingEquipments(true);
    try {
      const data = await getAllEquipmentsApi();
      setEquipments(data);
    } catch {
      // Giữ danh sách thiết bị rỗng nếu tải lỗi để không chặn danh sách lịch đặt
    } finally {
      setLoadingEquipments(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
    fetchEquipments();
  }, []);

  // Đếm số lượng theo từng tab (áp dụng từ khóa tìm kiếm để số đếm phản ánh đúng kết quả lọc)
  const countsByTab = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    const base = bookings.filter((b) => {
      if (!cleanQuery) return true;
      const hay = `#${b.id} ${b.equipmentCode || ""} ${b.equipmentName || ""} ${
        b.equipmentLocation || ""
      } ${b.purpose || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });

    const now = new Date();
    let upcoming = 0;
    let activeAndPast = 0;
    let cancelled = 0;

    for (const item of base) {
      const phase = classifyBookingPhase(item, now);
      if (phase === "UPCOMING") upcoming += 1;
      else if (phase === "CANCELLED") cancelled += 1;
      else activeAndPast += 1;
    }

    return {
      UPCOMING: upcoming,
      ACTIVE_AND_PAST: activeAndPast,
      CANCELLED: cancelled,
      ALL: base.length,
    };
  }, [bookings, keyword]);

  const filteredBookings = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");
    const now = new Date();

    const matched = bookings.filter((b) => {
      const phase = classifyBookingPhase(b, now);
      if (activeTab === "UPCOMING" && phase !== "UPCOMING") return false;
      if (
        activeTab === "ACTIVE_AND_PAST" &&
        phase !== "ONGOING" &&
        phase !== "PAST"
      ) {
        return false;
      }
      if (activeTab === "CANCELLED" && phase !== "CANCELLED") return false;

      if (!cleanQuery) return true;
      const hay = `#${b.id} ${b.equipmentCode || ""} ${b.equipmentName || ""} ${
        b.equipmentLocation || ""
      } ${b.purpose || ""}`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });

    return matched.sort((a, b) => {
      if (activeTab === "UPCOMING") {
        return (
          parseLocalDateTime(a.startTime).getTime() -
          parseLocalDateTime(b.startTime).getTime()
        );
      }
      if (activeTab === "CANCELLED") {
        const aTime = a.cancellation?.cancelledAt || a.startTime;
        const bTime = b.cancellation?.cancelledAt || b.startTime;
        return (
          parseLocalDateTime(bTime).getTime() -
          parseLocalDateTime(aTime).getTime()
        );
      }
      return (
        parseLocalDateTime(b.startTime).getTime() -
        parseLocalDateTime(a.startTime).getTime()
      );
    });
  }, [bookings, activeTab, keyword]);

  // Reset về trang 1 khi đổi tab hoặc từ khóa
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, keyword, pageSize]);

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage, pageSize]);

  const handleCancelledSuccess = async (updated) => {
    const cancelledInfo = updated || cancelTarget;
    setCancelTarget(null);
    setDetailTarget(null);
    setLastCancelledBooking(cancelledInfo || null);
    setNoticeMessage(
      `Đã hủy ca đặt #${cancelledInfo?.id || ""} thành công. Bạn có muốn đặt lại lịch đã hủy không?`
    );
    await fetchMyBookings();
  };

  const selectedEquipmentBookings = useMemo(() => {
    if (!equipmentInfoTarget?.equipment?.id) return [];
    return bookings.filter(
      (b) => b.equipmentId === equipmentInfoTarget.equipment.id
    );
  }, [bookings, equipmentInfoTarget]);

  const hasKeyword = keyword.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Biểu đồ chi tiết lượt đặt (phải) + Danh sách thiết bị (trái) */}
      <MyBookingsScheduleBoard
        equipments={equipments}
        bookings={bookings}
        loading={loading || loadingEquipments}
        onSelectEquipment={(equipment, clickedContext) =>
          setEquipmentInfoTarget({ equipment, clickedContext })
        }
        onSelectBooking={(booking) => setDetailTarget(booking)}
      />

      {/* Thanh công cụ: Tab phân nhóm + Tìm kiếm + Làm mới */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          {/* Dưới sm: select có nhãn "Trạng thái:" */}
          <div className="sm:hidden">
            <label htmlFor="my-bookings-mobile-tab" className="sr-only">
              Lọc theo trạng thái lịch đặt
            </label>
            <select
              id="my-bookings-mobile-tab"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
              className="h-10 w-fit rounded-xl border border-border-strong bg-surface px-3 text-sm font-medium text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
            >
              {BOOKING_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  Trạng thái: {tab.label} ({countsByTab[tab.value] ?? 0})
                </option>
              ))}
            </select>
          </div>

          {/* Từ sm trở lên: tab boxed */}
          <div
            role="tablist"
            aria-label="Phân nhóm lịch đặt của tôi"
            className="hidden sm:flex sm:items-center sm:gap-1"
          >
            {BOOKING_TABS.map((tab) => {
              const isSelected = activeTab === tab.value;
              const count = countsByTab[tab.value] ?? 0;

              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.value)}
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
              placeholder="Tìm mã ca, thiết bị, mục đích..."
              aria-label="Tìm kiếm trong lịch đặt của tôi"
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
            onClick={fetchMyBookings}
            className="h-10 shrink-0"
          >
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        </div>
      </div>

      {noticeMessage && (
        <Banner
          tone="info"
          title="Cập nhật lịch đặt"
          description={noticeMessage}
          onDismiss={() => {
            setNoticeMessage("");
            setLastCancelledBooking(null);
          }}
          action={
            lastCancelledBooking?.equipmentId ? (
              <Link
                to={
                  lastCancelledBooking.startTime &&
                  parseLocalDateTime(lastCancelledBooking.startTime) >
                    new Date()
                    ? `/equipments/${
                        lastCancelledBooking.equipmentId
                      }?date=${toLocalDateKey(
                        lastCancelledBooking.startTime
                      )}&start=${toLocalTimeKey(
                        lastCancelledBooking.startTime
                      )}&end=${toLocalTimeKey(lastCancelledBooking.endTime)}`
                    : `/equipments/${lastCancelledBooking.equipmentId}`
                }
                className="inline-flex h-9 items-center rounded-xl bg-primary px-3 text-xs font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
              >
                Đặt lại lịch
              </Link>
            ) : null
          }
        />
      )}

      {error && (
        <Banner
          tone="error"
          title="Không tải được lịch đặt"
          description={error}
          action={
            <Button
              variant="outline"
              onClick={fetchMyBookings}
              className="min-h-9 h-9 px-3 text-xs"
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* Bảng danh sách lịch đặt (@container để ẩn cột phụ khi khung vừa) */}
      <div className="@container overflow-hidden rounded-2xl border border-border-strong bg-surface">
        {loading ? (
          <div className="divide-y divide-border p-5 space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-2 pt-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded bg-foreground/10" />
                  <div className="h-3.5 w-72 max-w-full rounded bg-foreground/6" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-24 rounded-full bg-foreground/8" />
                  <div className="h-8 w-20 rounded-lg bg-foreground/8" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
              aria-hidden
            >
              <CalendarClock className="size-6" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {hasKeyword
                ? "Không tìm thấy lượt đặt nào khớp từ khóa"
                : activeTab === "UPCOMING"
                ? "Bạn chưa có ca đặt nào sắp diễn ra"
                : activeTab === "CANCELLED"
                ? "Chưa có lượt đặt nào bị hủy"
                : "Chưa có dữ liệu lịch sử sử dụng"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted text-pretty">
              {hasKeyword
                ? "Thử thay đổi từ khóa hoặc xóa tìm kiếm để xem lại danh sách."
                : activeTab === "UPCOMING"
                ? "Khám phá danh mục máy móc phòng thí nghiệm và giữ trước khung giờ thực hành của bạn."
                : "Các lượt đặt thiết bị của bạn sẽ được lưu trữ đầy đủ tại đây."}
            </p>
            {hasKeyword ? (
              <Button
                variant="outline"
                onClick={() => setKeyword("")}
                className="mt-5"
              >
                Xóa tìm kiếm
              </Button>
            ) : activeTab === "UPCOMING" ? (
              <Link
                to="/equipments"
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
              >
                <CalendarPlus className="size-4 shrink-0" aria-hidden />
                <span>Tìm thiết bị & Đặt lịch</span>
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            {/* Từ sm trở lên: Bảng dữ liệu chuẩn */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted">
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Thời gian
                    </th>
                    <th className="px-4 py-3">Thiết bị</th>
                    <th className="hidden @4xl:table-cell px-4 py-3">
                      Mục đích sử dụng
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
                    const durationMins = Math.round(
                      (parseLocalDateTime(booking.endTime).getTime() -
                        parseLocalDateTime(booking.startTime).getTime()) /
                        60000
                    );
                    const cancellable = canCancelBooking(booking);

                    return (
                      <tr
                        key={booking.id}
                        className="transition-colors hover:bg-surface-hover"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <p className="font-medium tabular-nums text-foreground">
                            {formatDateVi(booking.startTime)}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-muted">
                            {formatTimeRangeVi(
                              booking.startTime,
                              booking.endTime
                            )}
                            {durationMins > 0
                              ? ` · ${formatDurationVi(durationMins)}`
                              : ""}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-background px-1.5 py-0.5 font-mono text-xs font-medium text-muted">
                              {booking.equipmentCode}
                            </span>
                            <Link
                              to={`/equipments/${booking.equipmentId}`}
                              className="font-medium text-foreground outline-hidden hover:text-primary"
                            >
                              {booking.equipmentName}
                            </Link>
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            <span className="font-mono">#{booking.id}</span>
                            {booking.equipmentLocation
                              ? ` · ${booking.equipmentLocation}`
                              : ""}
                          </p>
                        </td>

                        <td className="hidden @4xl:table-cell max-w-xs px-4 py-3.5 align-top">
                          <p
                            className="truncate text-sm text-foreground/85"
                            title={booking.purpose}
                          >
                            {booking.purpose || "—"}
                          </p>
                          {booking.status === "CANCELLED" &&
                            booking.cancellation && (
                              <p
                                className="mt-0.5 truncate text-xs text-muted"
                                title={booking.cancellation.reason}
                              >
                                Hủy lúc{" "}
                                {formatDateTimeVi(
                                  booking.cancellation.cancelledAt
                                )}{" "}
                                · {booking.cancellation.reason}
                              </p>
                            )}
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
                                Hủy lịch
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

            {/* Dưới sm (Mobile 375px): Danh sách dòng gọn không tràn ngang */}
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
                          <span className="font-mono">
                            {booking.equipmentCode}
                          </span>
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
                      {booking.purpose && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted text-pretty">
                          {booking.purpose}
                        </p>
                      )}
                      {booking.status === "CANCELLED" &&
                        booking.cancellation && (
                          <p className="mt-1 text-xs text-muted text-pretty">
                            Lý do hủy: {booking.cancellation.reason}
                          </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        variant="outline"
                        onClick={() => setDetailTarget(booking)}
                        className="min-h-9 h-9 rounded-lg px-3 text-xs"
                      >
                        Xem chi tiết
                      </Button>
                      {cancellable && (
                        <Button
                          variant="danger"
                          onClick={() => setCancelTarget(booking)}
                          className="min-h-9 h-9 rounded-lg px-3 text-xs"
                        >
                          Hủy lịch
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

      {/* Modal xem chi tiết ca đặt */}
      <BookingDetailModal
        open={Boolean(detailTarget)}
        booking={detailTarget}
        onClose={() => setDetailTarget(null)}
        onRequestCancel={(target) => {
          setDetailTarget(null);
          setCancelTarget(target);
        }}
      />

      {/* Modal hủy lịch */}
      <CancelBookingModal
        open={Boolean(cancelTarget)}
        booking={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={handleCancelledSuccess}
      />

      {/* Modal xem chi tiết thiết bị khi bấm vào thiết bị hoặc ô trống trên bảng lịch */}
      <EquipmentInfoModal
        open={Boolean(equipmentInfoTarget)}
        equipment={equipmentInfoTarget?.equipment || null}
        bookings={selectedEquipmentBookings}
        clickedContext={equipmentInfoTarget?.clickedContext || null}
        onClose={() => setEquipmentInfoTarget(null)}
        onSelectBooking={(booking) => {
          setEquipmentInfoTarget(null);
          setDetailTarget(booking);
        }}
      />
    </div>
  );
}
