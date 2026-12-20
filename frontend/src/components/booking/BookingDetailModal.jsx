import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CalendarPlus, RotateCcw, X } from "lucide-react";
import BookingStatusBadge from "./BookingStatusBadge";
import Banner from "../common/Banner";
import Button from "../common/Button";
import {
  canCancelBooking,
  formatDateTimeVi,
  formatDateVi,
  formatDurationVi,
  formatTimeRangeVi,
  parseLocalDateTime,
  toLocalDateKey,
  toLocalTimeKey,
} from "../../utils/bookingTime";

export default function BookingDetailModal({
  open,
  booking,
  loading = false,
  error = "",
  onClose,
  onRequestCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const durationMins =
    booking?.startTime && booking?.endTime
      ? Math.round(
          (parseLocalDateTime(booking.endTime).getTime() -
            parseLocalDateTime(booking.startTime).getTime()) /
            60000
        )
      : 0;

  const allowCancel = Boolean(
    onRequestCancel && booking && canCancelBooking(booking)
  );

  const isCancelled = booking?.status === "CANCELLED";
  const isFutureCancelledSlot = Boolean(
    isCancelled &&
      booking?.startTime &&
      parseLocalDateTime(booking.startTime) > new Date()
  );
  const rebookHref = booking?.equipmentId
    ? isFutureCancelledSlot
      ? `/equipments/${booking.equipmentId}?date=${toLocalDateKey(
          booking.startTime
        )}&start=${toLocalTimeKey(booking.startTime)}&end=${toLocalTimeKey(
          booking.endTime
        )}`
      : `/equipments/${booking.equipmentId}`
    : "/equipments";

  const equipmentScheduleHref = booking?.equipmentId
    ? isFutureCancelledSlot
      ? rebookHref
      : booking.startTime &&
        toLocalDateKey(booking.startTime) >= toLocalDateKey(new Date())
      ? `/equipments/${booking.equipmentId}?date=${toLocalDateKey(
          booking.startTime
        )}`
      : `/equipments/${booking.equipmentId}`
    : null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-10 pb-6 sm:pt-[8vh]">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/30"
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-detail-title"
        className="relative z-10 flex max-h-[calc(100dvh-4rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-modal sm:max-h-[calc(100dvh-10vh)]"
      >
        {/* Header trắng cố định */}
        <div className="shrink-0 bg-surface px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id="booking-detail-title"
                className="text-lg font-semibold text-foreground"
              >
                Ca đặt{" "}
                <span className="font-mono">
                  #{booking?.id ?? "…"}
                </span>
              </h2>
              {booking && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <BookingStatusBadge booking={booking} />
                  {booking.createdAt && (
                    <span className="tabular-nums">
                      Đặt lúc {formatDateTimeVi(booking.createdAt)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết ca đặt"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        {/* Thân cuộn nền xám với các card trắng */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-background p-5 sm:p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="rounded-2xl border border-border-strong bg-surface p-5 space-y-3">
                <div className="h-4 w-1/3 rounded bg-foreground/10" />
                <div className="h-4 w-4/5 rounded bg-foreground/8" />
                <div className="h-4 w-3/5 rounded bg-foreground/8" />
                <div className="h-4 w-2/3 rounded bg-foreground/8" />
              </div>
              <div className="rounded-2xl border border-border-strong bg-surface p-5 space-y-2">
                <div className="h-4 w-1/4 rounded bg-foreground/10" />
                <div className="h-4 w-full rounded bg-foreground/8" />
              </div>
            </div>
          ) : error ? (
            <Banner tone="error" description={error} />
          ) : booking ? (
            <>
              {/* Card 1: Thông tin ca đặt */}
              <section className="rounded-2xl border border-border-strong bg-surface p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-foreground">
                  Thông tin ca sử dụng
                </h3>
                <dl className="mt-3 divide-y divide-border text-sm">
                  <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="text-muted">Thiết bị</dt>
                    <dd className="min-w-0 font-medium text-foreground">
                      <Link
                        to={`/equipments/${booking.equipmentId}`}
                        onClick={onClose}
                        className="inline-flex flex-wrap items-center gap-1.5 text-foreground outline-hidden hover:text-primary"
                      >
                        <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs text-muted">
                          {booking.equipmentCode}
                        </span>
                        <span className="break-words">{booking.equipmentName}</span>
                      </Link>
                    </dd>
                  </div>

                  <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="text-muted">Vị trí</dt>
                    <dd className="min-w-0 text-foreground break-words">
                      {booking.equipmentLocation || "—"}
                    </dd>
                  </div>

                  <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="text-muted">Ngày sử dụng</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {formatDateVi(booking.startTime)}
                    </dd>
                  </div>

                  <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="text-muted">Khung giờ</dt>
                    <dd className="tabular-nums text-foreground">
                      <span className="font-medium">
                        {formatTimeRangeVi(booking.startTime, booking.endTime)}
                      </span>
                      {durationMins > 0 && (
                        <span className="ml-2 text-xs text-muted">
                          ({formatDurationVi(durationMins)})
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="grid gap-1 pt-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="text-muted">Người đặt</dt>
                    <dd className="min-w-0 text-foreground">
                      <span className="font-medium">
                        {booking.userFullName || booking.username}
                      </span>
                      {booking.username && (
                        <span className="ml-1.5 font-mono text-xs text-muted">
                          @{booking.username}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Card 2: Mục đích sử dụng */}
              <section className="rounded-2xl border border-border-strong bg-surface p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-foreground">
                  Mục đích sử dụng
                </h3>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm/6 text-foreground/85 text-pretty">
                  {booking.purpose || "—"}
                </p>
              </section>

              {/* Card 3: Thông tin hủy (nếu đã hủy) */}
              {isCancelled && booking.cancellation && (
                <section className="rounded-2xl border border-border-strong bg-surface p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-foreground">
                    Thông tin hủy lịch
                  </h3>
                  <dl className="mt-3 divide-y divide-border text-sm">
                    <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                      <dt className="text-muted">Thời điểm hủy</dt>
                      <dd className="tabular-nums text-foreground">
                        {formatDateTimeVi(booking.cancellation.cancelledAt)}
                      </dd>
                    </div>
                    <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                      <dt className="text-muted">Người hủy</dt>
                      <dd className="min-w-0 text-foreground">
                        <span className="font-medium">
                          {booking.cancellation.cancelledByFullName ||
                            booking.cancellation.cancelledByUsername}
                        </span>
                        {booking.cancellation.cancelledByUsername && (
                          <span className="ml-1.5 font-mono text-xs text-muted">
                            @{booking.cancellation.cancelledByUsername}
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="grid gap-1 pt-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                      <dt className="text-muted">Lý do hủy</dt>
                      <dd className="min-w-0 whitespace-pre-wrap break-words text-foreground/85 text-pretty">
                        {booking.cancellation.reason || "—"}
                      </dd>
                    </div>
                  </dl>
                </section>
              )}

              {/* Gợi ý đặt lại lịch đã hủy */}
              {isCancelled && (
                <section className="rounded-2xl border border-primary/25 bg-primary-light p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-primary">
                        Bạn có muốn đặt lại lịch đã hủy không?
                      </p>
                      <p className="mt-0.5 text-xs text-foreground/80 text-pretty">
                        {isFutureCancelledSlot
                          ? "Khung giờ cũ vẫn nằm trong tương lai và có thể đặt lại nếu chưa có người chọn."
                          : "Khung giờ cũ đã qua, bạn có thể chọn khung giờ mới cho thiết bị này."}
                      </p>
                    </div>
                    <Link
                      to={rebookHref}
                      onClick={onClose}
                      className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
                    >
                      <RotateCcw className="size-3.5 shrink-0" aria-hidden />
                      <span>Đặt lại lịch</span>
                    </Link>
                  </div>
                </section>
              )}
            </>
          ) : null}
        </div>

        {/* Footer cố định */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-6 py-4">
          <Button variant="secondary" onClick={onClose} className="min-h-10">
            Đóng
          </Button>
          {allowCancel && (
            <Button
              variant="danger"
              onClick={() => onRequestCancel(booking)}
              className="min-h-10"
            >
              Hủy lượt đặt
            </Button>
          )}
          {equipmentScheduleHref && (
            <Link
              to={equipmentScheduleHref}
              onClick={onClose}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
            >
              <CalendarPlus className="size-4 shrink-0" aria-hidden />
              <span>Xem lịch & Đặt thiết bị</span>
            </Link>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
