import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CalendarPlus, Clock, MapPin, X } from "lucide-react";
import EquipmentStatusBadge from "./EquipmentStatusBadge";
import BookingStatusBadge from "../booking/BookingStatusBadge";
import Button from "../common/Button";
import {
  classifyBookingPhase,
  formatDateVi,
  formatTimeRangeVi,
  parseLocalDateTime,
} from "../../utils/bookingTime";

function pad2(n) {
  return String(n).padStart(2, "0");
}

export default function EquipmentInfoModal({
  open,
  equipment,
  bookings = [],
  clickedContext = null,
  onClose,
  onSelectBooking,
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

  const stats = useMemo(() => {
    const now = new Date();
    let upcoming = 0;
    let activeAndPast = 0;
    let cancelled = 0;

    for (const item of bookings) {
      const phase = classifyBookingPhase(item, now);
      if (phase === "UPCOMING") upcoming += 1;
      else if (phase === "CANCELLED") cancelled += 1;
      else activeAndPast += 1;
    }

    return { upcoming, activeAndPast, cancelled, total: bookings.length };
  }, [bookings]);

  const recentBookings = useMemo(() => {
    return [...bookings]
      .sort(
        (a, b) =>
          parseLocalDateTime(b.startTime).getTime() -
          parseLocalDateTime(a.startTime).getTime()
      )
      .slice(0, 5);
  }, [bookings]);

  if (!open || !equipment) return null;

  const isAvailable = equipment.status === "AVAILABLE";
  const quickBookHref = clickedContext?.dateKey
    ? `/equipments/${equipment.id}?date=${clickedContext.dateKey}${
        clickedContext.hour != null ? `&hour=${clickedContext.hour}` : ""
      }`
    : `/equipments/${equipment.id}`;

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
        aria-labelledby="equipment-info-title"
        className="relative z-10 flex max-h-[calc(100dvh-4rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-modal sm:max-h-[calc(100dvh-10vh)]"
      >
        {/* Header trắng cố định */}
        <div className="shrink-0 bg-surface px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {equipment.equipmentCode && (
                  <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs font-medium text-muted">
                    {equipment.equipmentCode}
                  </span>
                )}
                <EquipmentStatusBadge status={equipment.status} />
              </div>
              <h2
                id="equipment-info-title"
                className="mt-2 text-lg font-semibold text-foreground text-balance"
              >
                {equipment.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thông tin thiết bị"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        {/* Thân cuộn nền xám với các card trắng */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-background p-5 sm:p-6">
          {clickedContext?.dateKey && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary-light px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-primary">
                <Clock className="size-4 shrink-0" aria-hidden />
                <span>
                  Ô lịch đang chọn:{" "}
                  <strong className="font-semibold tabular-nums">
                    {formatDateVi(clickedContext.dateKey)}
                    {clickedContext.hour != null
                      ? ` · ${pad2(clickedContext.hour)}:00`
                      : ""}
                  </strong>
                </span>
              </div>
              {isAvailable && (
                <Link
                  to={quickBookHref}
                  onClick={onClose}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
                >
                  <CalendarPlus className="size-3.5 shrink-0" aria-hidden />
                  <span>Đặt lịch ngày này</span>
                </Link>
              )}
            </div>
          )}

          {/* Card 1: Thông tin chi tiết thiết bị */}
          <section className="rounded-2xl border border-border-strong bg-surface p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-foreground">
              Thông tin thiết bị
            </h3>
            <dl className="mt-3 divide-y divide-border text-sm">
              <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-muted">Mã thiết bị</dt>
                <dd className="font-mono font-medium text-foreground">
                  {equipment.equipmentCode || "—"}
                </dd>
              </div>
              <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-muted">Trạng thái</dt>
                <dd>
                  <EquipmentStatusBadge status={equipment.status} />
                </dd>
              </div>
              <div className="grid gap-1 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-muted">Vị trí</dt>
                <dd className="flex items-center gap-1.5 min-w-0 text-foreground break-words">
                  <MapPin className="size-3.5 shrink-0 text-muted" aria-hidden />
                  <span>{equipment.location || "Chưa cập nhật vị trí"}</span>
                </dd>
              </div>
              <div className="grid gap-1 pt-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-muted">Mô tả</dt>
                <dd className="min-w-0 whitespace-pre-wrap break-words text-foreground/85 text-pretty">
                  {equipment.description || "Chưa có mô tả chi tiết."}
                </dd>
              </div>
            </dl>
          </section>

          {/* Card 2: Lượt đặt của bạn trên thiết bị này */}
          <section className="rounded-2xl border border-border-strong bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Lượt đặt của bạn trên thiết bị này
              </h3>
              <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
                {stats.total} lượt
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-border bg-background/60 px-3 py-2 text-center">
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {stats.upcoming}
                </p>
                <p className="text-[11px] text-muted">Sắp diễn ra</p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 px-3 py-2 text-center">
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {stats.activeAndPast}
                </p>
                <p className="text-[11px] text-muted">Đang & Đã qua</p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 px-3 py-2 text-center">
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {stats.cancelled}
                </p>
                <p className="text-[11px] text-muted">Đã hủy</p>
              </div>
            </div>

            {recentBookings.length === 0 ? (
              <p className="mt-3 text-xs text-muted">
                Bạn chưa có lượt đặt nào cho thiết bị này.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-border rounded-xl border border-border">
                {recentBookings.map((booking) => (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onSelectBooking) onSelectBooking(booking);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-xs transition-colors hover:bg-surface-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium tabular-nums text-foreground">
                        {formatDateVi(booking.startTime)} ·{" "}
                        {formatTimeRangeVi(booking.startTime, booking.endTime)}
                      </p>
                      <p className="mt-0.5 truncate text-muted">
                        #{booking.id} · {booking.purpose || "Không có ghi chú"}
                      </p>
                    </div>
                    <BookingStatusBadge booking={booking} />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer cố định */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-6 py-4">
          <Button variant="secondary" onClick={onClose} className="min-h-10">
            Đóng
          </Button>
          <Link
            to={quickBookHref}
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
          >
            <CalendarPlus className="size-4 shrink-0" aria-hidden />
            <span>
              {isAvailable ? "Xem lịch & Đặt thiết bị" : "Xem lịch thiết bị"}
            </span>
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
