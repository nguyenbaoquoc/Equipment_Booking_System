import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  CalendarPlus,
  Clock,
  MapPin,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getAllEquipmentsApi } from "../services/equipmentService";
import {
  getAllBookingsApi,
  getMyBookingsApi,
} from "../services/bookingService";
import QuickBookDrawer from "../components/booking/QuickBookDrawer";
import BookingDetailModal from "../components/booking/BookingDetailModal";
import CancelBookingModal from "../components/booking/CancelBookingModal";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import {
  canCancelBooking,
  formatDateVi,
  formatRelativeUntilVi,
  formatTimeRangeVi,
  parseLocalDateTime,
  startOfLocalDay,
  toLocalDateKey,
} from "../utils/bookingTime";

export default function DashboardPage() {
  const { user, isManager } = useAuth();

  const [equipments, setEquipments] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [todayLabBookingsCount, setTodayLabBookingsCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickBookTarget, setQuickBookTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadDashboardData = async () => {
    setLoading(true);
    setError("");
    try {
      const todayKey = toLocalDateKey(startOfLocalDay(new Date()));
      const requests = [getAllEquipmentsApi(), getMyBookingsApi()];
      if (isManager) {
        requests.push(
          getAllBookingsApi({
            status: "CONFIRMED",
            from: `${todayKey}T00:00:00`,
            to: `${todayKey}T23:59:59`,
          })
        );
      }

      const [eqList, bookingList, labTodayList] = await Promise.all(requests);
      setEquipments(eqList);
      setMyBookings(bookingList);
      if (isManager) {
        setTodayLabBookingsCount(Array.isArray(labTodayList) ? labTodayList.length : 0);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải dữ liệu tổng quan phòng Lab."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [isManager]);

  const availableEquipments = useMemo(
    () => equipments.filter((eq) => eq.status === "AVAILABLE"),
    [equipments]
  );

  const upcomingBookings = useMemo(() => {
    const now = new Date();
    return myBookings
      .filter(
        (b) =>
          b.status === "CONFIRMED" && parseLocalDateTime(b.endTime) > now
      )
      .sort(
        (a, b) =>
          parseLocalDateTime(a.startTime).getTime() -
          parseLocalDateTime(b.startTime).getTime()
      );
  }, [myBookings]);

  const confirmedBookingsCount = useMemo(
    () => myBookings.filter((b) => b.status === "CONFIRMED").length,
    [myBookings]
  );

  const nearestBooking = upcomingBookings[0] || null;

  return (
    <div className="space-y-6">
      {error && (
        <Banner
          tone="error"
          title="Không tải được tổng quan"
          description={error}
          action={
            <Button
              variant="outline"
              onClick={loadDashboardData}
              className="min-h-9 h-9 px-3 text-xs"
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* KHỐI 1: DẢI 4 Ô SỐ LIỆU CHIA KẺ (1 khối thống nhất, 1 màu chữ theo dashboard.md) */}
      <section
        aria-label="Chỉ số tổng quan"
        className="grid grid-cols-2 divide-y divide-border rounded-2xl border border-border-strong bg-surface lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-4 sm:p-5 lg:border-r lg:border-border">
          <p className="text-xs font-medium text-muted">Thiết bị sẵn sàng</p>
          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
            {loading
              ? "—"
              : `${availableEquipments.length} / ${equipments.length}`}
          </p>
          <p className="mt-1 text-xs text-muted">Đang mở nhận đặt lịch</p>
        </div>

        <div className="border-l border-border p-4 sm:p-5 lg:border-l-0">
          <p className="text-xs font-medium text-muted">Ca sắp tới của bạn</p>
          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
            {loading ? "—" : upcomingBookings.length}
          </p>
          <p className="mt-1 text-xs text-muted">Đang ở trạng thái xác nhận</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-muted">Ca gần nhất tiếp theo</p>
          <p className="mt-2 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
            {loading
              ? "—"
              : nearestBooking
              ? formatRelativeUntilVi(nearestBooking.startTime)
              : "Đang rảnh"}
          </p>
          <p className="mt-1 truncate text-xs text-muted">
            {nearestBooking
              ? `${nearestBooking.equipmentCode} · ${formatTimeRangeVi(
                  nearestBooking.startTime,
                  nearestBooking.endTime
                )}`
              : "Chưa có ca đặt sắp diễn ra"}
          </p>
        </div>

        <div className="border-l border-border p-4 sm:p-5 lg:border-l-0">
          {isManager ? (
            <>
              <p className="text-xs font-medium text-muted">
                Lượt đặt Lab hôm nay
              </p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
                {loading || todayLabBookingsCount === null
                  ? "—"
                  : todayLabBookingsCount}
              </p>
              <Link
                to="/manage/bookings"
                className="mt-1 inline-block truncate text-xs font-medium text-primary outline-hidden hover:underline"
              >
                Quản lý toàn bộ lượt đặt
              </Link>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-muted">
                Tổng lượt đã xác nhận
              </p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
                {loading ? "—" : confirmedBookingsCount}
              </p>
              <p className="mt-1 truncate text-xs text-muted">
                Tài khoản @{user?.username}
              </p>
            </>
          )}
        </div>
      </section>

      {/* KHỐI 2: LƯỚI 2 CỘT (Widget chính col-span-2 + Widget phụ col-span-1, kết thúc cân nhau) */}
      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        {/* Cột chính (2/3): Lịch sắp diễn ra của tôi (tối đa 5 mục) */}
        <section
          aria-labelledby="upcoming-bookings-heading"
          className="rounded-2xl border border-border-strong bg-surface lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2
              id="upcoming-bookings-heading"
              className="text-base font-semibold text-foreground"
            >
              Ca đặt sắp diễn ra của bạn
            </h2>
            {upcomingBookings.length > 0 && (
              <Link
                to="/my-bookings"
                className="inline-flex h-8 items-center text-xs font-medium text-muted outline-hidden transition-colors hover:text-foreground"
              >
                Xem tất cả
              </Link>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-border p-5 space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="pt-3 first:pt-0 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-foreground/10" />
                  <div className="h-3.5 w-1/2 rounded bg-foreground/6" />
                </div>
              ))}
            </div>
          ) : upcomingBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <span
                className="inline-flex size-11 items-center justify-center rounded-2xl bg-background text-muted"
                aria-hidden
              >
                <CalendarClock className="size-5" />
              </span>
              <p className="mt-3 text-base font-semibold text-foreground">
                Bạn chưa có ca đặt thiết bị nào sắp diễn ra
              </p>
              <p className="mt-1 max-w-md text-sm text-muted text-pretty">
                Tra cứu các máy móc đang rảnh trong phòng thí nghiệm và giữ trước
                khung giờ thực hành của bạn.
              </p>
              <Link
                to="/equipments"
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
              >
                <CalendarPlus className="size-4 shrink-0" aria-hidden />
                <span>Tìm thiết bị & Đặt lịch</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {upcomingBookings.slice(0, 5).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col gap-2.5 px-5 py-4 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs font-medium text-muted">
                        {booking.equipmentCode}
                      </span>
                      <Link
                        to={`/equipments/${booking.equipmentId}`}
                        className="truncate text-sm font-semibold text-foreground outline-hidden hover:text-primary"
                      >
                        {booking.equipmentName}
                      </Link>
                    </div>

                    <p className="mt-1 line-clamp-1 text-xs text-muted">
                      Mục đích: {booking.purpose}
                    </p>

                    {booking.equipmentLocation && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                        <MapPin className="size-3 shrink-0" aria-hidden />
                        <span className="truncate">
                          {booking.equipmentLocation}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                    <div className="flex flex-col sm:items-end">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums text-foreground">
                        <Clock className="size-3.5 shrink-0 text-muted" aria-hidden />
                        <span>
                          {formatTimeRangeVi(booking.startTime, booking.endTime)}
                        </span>
                      </span>
                      <span className="text-xs tabular-nums text-muted">
                        {formatDateVi(booking.startTime)} ·{" "}
                        {formatRelativeUntilVi(booking.startTime)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        onClick={() => setDetailTarget(booking)}
                        className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                      >
                        Chi tiết
                      </Button>
                      {canCancelBooking(booking) && (
                        <Button
                          variant="danger"
                          onClick={() => setCancelTarget(booking)}
                          className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                        >
                          Hủy
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Cột phụ (1/3): Đặt nhanh thiết bị đang sẵn sàng (tối đa 5 mục) */}
        <section
          aria-labelledby="quick-equipments-heading"
          className="rounded-2xl border border-border-strong bg-surface"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2
              id="quick-equipments-heading"
              className="text-base font-semibold text-foreground"
            >
              Đặt nhanh thiết bị
            </h2>
            {availableEquipments.length > 0 && (
              <Link
                to="/equipments"
                className="inline-flex h-8 items-center text-xs font-medium text-muted outline-hidden transition-colors hover:text-foreground"
              >
                Xem tất cả
              </Link>
            )}
          </div>

          {loading ? (
            <div className="space-y-3 p-5 animate-pulse">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-12 rounded-xl bg-foreground/8" />
              ))}
            </div>
          ) : availableEquipments.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted">
              Hiện chưa có thiết bị nào ở trạng thái sẵn sàng nhận đặt.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {availableEquipments.slice(0, 5).map((eq) => (
                <div
                  key={eq.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/equipments/${eq.id}`}
                      className="block truncate text-sm font-medium text-foreground outline-hidden hover:text-primary"
                    >
                      {eq.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      <span className="font-mono">{eq.equipmentCode}</span> ·{" "}
                      {eq.location}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => setQuickBookTarget(eq)}
                    className="min-h-8 h-8 shrink-0 rounded-lg px-2.5 text-xs"
                  >
                    Đặt nhanh
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Ngăn kéo Đặt lịch nhanh ngay trên trang Tổng quan */}
      <QuickBookDrawer
        equipment={quickBookTarget}
        open={Boolean(quickBookTarget)}
        onClose={() => setQuickBookTarget(null)}
        onBookingCreated={() => {
          loadDashboardData();
        }}
      />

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
        onCancelled={() => {
          setCancelTarget(null);
          loadDashboardData();
        }}
      />
    </div>
  );
}
