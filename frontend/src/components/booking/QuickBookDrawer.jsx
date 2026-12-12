import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarCheck2,
  CheckCircle2,
  CircleAlert,
  Clock,
  LoaderCircle,
  MapPin,
  X,
} from "lucide-react";
import { getEquipmentBusySlotsApi } from "../../services/equipmentService";
import { createBookingApi } from "../../services/bookingService";
import EquipmentStatusBadge from "../equipment/EquipmentStatusBadge";
import Banner from "../common/Banner";
import Button from "../common/Button";
import HorizontalScrollStrip from "../common/HorizontalScrollStrip";
import {
  MAX_ADVANCE_DAYS,
  MAX_DURATION_HOURS,
  PURPOSE_MAX_LENGTH,
  addDays,
  addHoursToTimeStr,
  buildBookableDays,
  formatDateVi,
  formatDurationVi,
  formatTimeRangeVi,
  getBusySlotsForDate,
  getDefaultBookingDraft,
  getSuggestedFreeSlotsForDate,
  startOfLocalDay,
  toLocalDateKey,
  toLocalIsoDateTime,
  validateBookingWindow,
} from "../../utils/bookingTime";
import { cn } from "../../utils/cn";

export default function QuickBookDrawer({
  equipment,
  open,
  onClose,
  onBookingCreated,
}) {
  const [busySlots, setBusySlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [dateStr, setDateStr] = useState("");
  const [startTimeStr, setStartTimeStr] = useState("08:00");
  const [endTimeStr, setEndTimeStr] = useState("10:00");
  const [purpose, setPurpose] = useState("");
  const [purposeError, setPurposeError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const bookableDays = useMemo(() => buildBookableDays(new Date()), [open]);

  const loadBusySlots = async (targetEquipmentId) => {
    if (!targetEquipmentId) return;
    setLoadingSlots(true);
    setSlotsError("");
    try {
      const fromDate = startOfLocalDay(new Date());
      const toDate = addDays(fromDate, MAX_ADVANCE_DAYS + 1);
      const fromIso = `${toLocalDateKey(fromDate)}T00:00:00`;
      const toIso = `${toLocalDateKey(toDate)}T23:59:59`;
      const data = await getEquipmentBusySlotsApi(targetEquipmentId, {
        from: fromIso,
        to: toIso,
      });
      setBusySlots(data);
    } catch (err) {
      setSlotsError(
        err.response?.data?.message ||
          "Không thể tải danh sách khung giờ bận của thiết bị."
      );
    } finally {
      setLoadingSlots(false);
    }
  };

  // Khởi tạo dữ liệu mới mỗi khi mở Drawer cho một thiết bị
  useEffect(() => {
    if (!open || !equipment?.id) return;

    const draft = getDefaultBookingDraft(new Date());
    setDateStr(draft.dateStr);
    setStartTimeStr(draft.startTimeStr);
    setEndTimeStr(draft.endTimeStr);
    setPurpose("");
    setPurposeError("");
    setSubmitError("");
    setConfirmedBooking(null);

    loadBusySlots(equipment.id);
  }, [open, equipment?.id]);

  // Đóng bằng phím Escape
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

  const dayBusySlots = useMemo(
    () => getBusySlotsForDate(dateStr, busySlots),
    [dateStr, busySlots]
  );

  const suggestedFreeSlots = useMemo(
    () => getSuggestedFreeSlotsForDate(dateStr, busySlots, new Date()),
    [dateStr, busySlots]
  );

  const timeValidation = useMemo(
    () =>
      validateBookingWindow({
        dateStr,
        startTimeStr,
        endTimeStr,
        busySlots,
        now: new Date(),
      }),
    [dateStr, startTimeStr, endTimeStr, busySlots]
  );

  const busyDaySet = useMemo(() => {
    const map = new Set();
    for (const day of bookableDays) {
      if (getBusySlotsForDate(day.dateKey, busySlots).length > 0) {
        map.add(day.dateKey);
      }
    }
    return map;
  }, [bookableDays, busySlots]);

  const handleQuickDuration = (hours) => {
    const nextEnd = addHoursToTimeStr(startTimeStr, hours);
    if (nextEnd) {
      setEndTimeStr(nextEnd);
      setSubmitError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setPurposeError("");

    if (!equipment || equipment.status !== "AVAILABLE") {
      setSubmitError("Thiết bị này hiện đang ngừng nhận đặt lịch.");
      return;
    }

    const freshValidation = validateBookingWindow({
      dateStr,
      startTimeStr,
      endTimeStr,
      busySlots,
      now: new Date(),
    });

    if (!freshValidation.valid) {
      setSubmitError(freshValidation.error);
      return;
    }

    const cleanPurpose = purpose.trim();
    if (!cleanPurpose) {
      setPurposeError("Chưa nhập mục đích sử dụng thiết bị.");
      return;
    }
    if (cleanPurpose.length > PURPOSE_MAX_LENGTH) {
      setPurposeError(`Mục đích sử dụng tối đa ${PURPOSE_MAX_LENGTH} ký tự.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBookingApi({
        equipmentId: equipment.id,
        startTime: toLocalIsoDateTime(dateStr, startTimeStr),
        endTime: toLocalIsoDateTime(dateStr, endTimeStr),
        purpose: cleanPurpose,
      });

      setConfirmedBooking(created);
      await loadBusySlots(equipment.id);
      if (onBookingCreated) {
        onBookingCreated(created);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Không thể tạo lượt đặt lịch. Vui lòng kiểm tra lại khung giờ.";
      setSubmitError(msg);
      // Tải lại busy-slots phòng trường hợp có người vừa đặt trước đó 1 giây
      loadBusySlots(equipment.id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmedBooking(null);
    setPurpose("");
    setPurposeError("");
    setSubmitError("");
  };

  const handleBackdropClick = () => {
    // Nếu chưa gõ mục đích hoặc đã đặt xong thì cho bấm nền mờ đóng nhanh 1 chạm
    if (!purpose.trim() || confirmedBooking) {
      onClose();
    }
  };

  const isAvailable = equipment?.status === "AVAILABLE";

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex justify-end",
        open ? "pointer-events-auto" : "pointer-events-none"
      )}
      aria-hidden={!open}
    >
      {/* Lớp phủ mờ bg-black/15 để vẫn nhìn thấy danh sách thiết bị phía sau (overlay.md) */}
      <div
        onClick={handleBackdropClick}
        className={cn(
          "fixed inset-0 bg-black/15 transition-opacity ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          open ? "duration-500 opacity-100" : "duration-350 opacity-0"
        )}
      />

      {/* Khung Panel trượt từ phải w-full sm:w-[28rem] */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-book-title"
        inert={!open ? "" : undefined}
        className={cn(
          "relative z-10 flex h-full w-full flex-col border-l border-border bg-surface shadow-modal sm:w-[28rem]",
          "transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          open ? "duration-500 translate-x-0" : "duration-350 translate-x-full"
        )}
      >
        {/* Tầng 1: Header cố định */}
        <div className="shrink-0 border-b border-border px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {equipment?.equipmentCode && (
                  <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs font-medium text-muted">
                    {equipment.equipmentCode}
                  </span>
                )}
                {equipment?.status && (
                  <EquipmentStatusBadge status={equipment.status} />
                )}
              </div>
              <h2
                id="quick-book-title"
                className="mt-2 text-lg font-semibold text-foreground text-balance"
              >
                {equipment?.name || "Đặt lịch thiết bị"}
              </h2>
              {equipment?.location && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{equipment.location}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng ngăn đặt lịch nhanh"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          {equipment?.id && (
            <div className="mt-3">
              <Link
                to={`/equipments/${equipment.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary outline-hidden hover:underline"
              >
                <span>Mở trang trục lịch 7 ngày chi tiết</span>
                <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
              </Link>
            </div>
          )}
        </div>

        {/* Tầng 2: Thân cuộn dọc */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {confirmedBooking ? (
            /* Trạng thái vừa đặt thành công (O3) */
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-start gap-3">
                  <CalendarCheck2
                    className="mt-0.5 size-5 shrink-0 text-emerald-700"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-emerald-800">
                      Đặt lịch thiết bị thành công
                    </p>
                    <p className="mt-1 text-sm text-foreground/80">
                      Khung giờ của bạn đã được xác nhận và khóa chống trùng trên
                      hệ thống.
                    </p>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 border-t border-emerald-200/70 pt-3.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Mã ca đặt</dt>
                    <dd className="font-mono font-medium text-foreground tabular-nums">
                      #{confirmedBooking.id}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Ngày sử dụng</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatDateVi(confirmedBooking.startTime)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Khung giờ</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatTimeRangeVi(
                        confirmedBooking.startTime,
                        confirmedBooking.endTime
                      )}
                    </dd>
                  </div>
                  <div className="pt-1">
                    <dt className="text-xs text-muted">Mục đích sử dụng</dt>
                    <dd className="mt-0.5 text-sm text-foreground break-words">
                      {confirmedBooking.purpose}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  onClick={handleBookAnother}
                  className="flex-1"
                >
                  Đặt thêm ca khác
                </Button>
                <Link
                  to="/my-bookings"
                  onClick={onClose}
                  className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
                >
                  Xem Lịch đặt của tôi
                </Link>
              </div>
            </div>
          ) : !isAvailable ? (
            <Banner
              tone="warning"
              title="Thiết bị đang tạm ngừng nhận đặt mới"
              description="Quản lý phòng Lab đang khóa nhận đặt mới cho thiết bị này. Bạn vẫn có thể mở trang chi tiết để xem các lịch đã xác nhận."
            />
          ) : (
            <form
              id="quick-book-form"
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6"
            >
              {submitError && (
                <Banner tone="error" description={submitError} />
              )}

              {slotsError && (
                <Banner tone="warning" description={slotsError} />
              )}

              {/* Bước 1: Dải 15 ngày (Hôm nay -> +14 ngày) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    1. Chọn ngày sử dụng
                  </span>
                  <span className="text-xs text-muted">
                    Tối đa +{MAX_ADVANCE_DAYS} ngày
                  </span>
                </div>

                <HorizontalScrollStrip
                  selectedKey={dateStr}
                  showSlider={true}
                  showArrows={true}
                >
                  {bookableDays.map((day) => {
                    const isSelected = day.dateKey === dateStr;
                    const hasBusy = busyDaySet.has(day.dateKey);

                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        data-selected={isSelected ? "true" : undefined}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setDateStr(day.dateKey);
                          setSubmitError("");
                        }}
                        className={cn(
                          "flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 text-center outline-hidden transition-colors",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border-strong bg-surface text-foreground hover:bg-button-hover"
                        )}
                      >
                        <span
                          className={cn(
                            "text-xs",
                            isSelected
                              ? "text-primary-foreground/85"
                              : "text-muted"
                          )}
                        >
                          {day.weekdayShort}
                        </span>
                        <span className="mt-0.5 text-sm font-semibold tabular-nums">
                          {day.dayNumber}/{day.monthNumber}
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "mt-1 size-1.5 rounded-full",
                            hasBusy
                              ? isSelected
                                ? "bg-primary-foreground"
                                : "bg-amber-500"
                              : "bg-transparent"
                          )}
                        />
                      </button>
                    );
                  })}
                </HorizontalScrollStrip>
              </div>

              {/* Bước 2: Tình trạng khung giờ trong ngày đang chọn */}
              <div className="space-y-2.5 rounded-2xl border border-border-strong bg-background/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Tình trạng ngày {formatDateVi(dateStr)}
                  </span>
                  {loadingSlots && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <LoaderCircle
                        className="size-3.5 animate-spin motion-reduce:animate-none"
                        aria-hidden
                      />
                      <span>Đang tải lịch...</span>
                    </span>
                  )}
                </div>

                {dayBusySlots.length === 0 ? (
                  <p className="text-xs text-emerald-700">
                    Chưa có ca đặt nào trong ngày này — thiết bị đang trống cả ngày.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted">Các khung giờ đã kín:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {dayBusySlots.map((slot, idx) => (
                        <span
                          key={slot.bookingId || `${slot.startTime}-${idx}`}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums",
                            slot.mine
                              ? "bg-primary-light text-primary"
                              : "bg-secondary text-foreground/80"
                          )}
                        >
                          <Clock className="size-3 shrink-0" aria-hidden />
                          <span>
                            {formatTimeRangeVi(slot.startTime, slot.endTime)}
                          </span>
                          <span>
                            {slot.mine ? "(Ca của bạn)" : "(Đã đặt)"}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {suggestedFreeSlots.length > 0 && (
                  <div className="pt-1">
                    <p className="mb-1.5 text-xs text-muted">
                      Gợi ý chọn nhanh khe giờ trống:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedFreeSlots.map((win) => {
                        const isPicked =
                          startTimeStr === win.startTimeStr &&
                          endTimeStr === win.endTimeStr;
                        return (
                          <button
                            key={`${win.startTimeStr}-${win.endTimeStr}`}
                            type="button"
                            onClick={() => {
                              setStartTimeStr(win.startTimeStr);
                              setEndTimeStr(win.endTimeStr);
                              setSubmitError("");
                            }}
                            className={cn(
                              "inline-flex h-8 items-center rounded-full px-3 text-xs font-medium tabular-nums outline-hidden transition-colors",
                              isPicked
                                ? "bg-primary text-primary-foreground"
                                : "border border-border-strong bg-surface text-foreground hover:bg-button-hover"
                            )}
                          >
                            {win.startTimeStr} – {win.endTimeStr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Bước 3: Chọn giờ Bắt đầu - Kết thúc + Kiểm tra quy tắc tức thì */}
              <div className="space-y-3">
                <span className="block text-sm font-medium text-foreground">
                  2. Khung giờ sử dụng{" "}
                  <span className="font-normal text-muted">
                    (tối đa {MAX_DURATION_HOURS} giờ)
                  </span>
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="drawer-start-time"
                      className="block text-xs font-medium text-muted"
                    >
                      Giờ bắt đầu
                    </label>
                    <input
                      id="drawer-start-time"
                      type="time"
                      step="900"
                      value={startTimeStr}
                      onChange={(e) => {
                        setStartTimeStr(e.target.value);
                        setSubmitError("");
                      }}
                      className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground tabular-nums outline-hidden transition-colors focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="drawer-end-time"
                      className="block text-xs font-medium text-muted"
                    >
                      Giờ kết thúc
                    </label>
                    <input
                      id="drawer-end-time"
                      type="time"
                      step="900"
                      value={endTimeStr}
                      onChange={(e) => {
                        setEndTimeStr(e.target.value);
                        setSubmitError("");
                      }}
                      className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground tabular-nums outline-hidden transition-colors focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs text-muted">Thời lượng nhanh:</span>
                  {[1, 2, 3, 4].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => handleQuickDuration(h)}
                      className="inline-flex h-7 items-center rounded-full bg-foreground/5 px-2.5 text-xs font-medium text-foreground/75 outline-hidden transition-colors hover:bg-foreground/10 hover:text-foreground"
                    >
                      +{h} giờ
                    </button>
                  ))}
                </div>

                {/* Thanh phản hồi hợp lệ tức thì */}
                <div
                  className={cn(
                    "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs",
                    timeValidation.valid
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  )}
                >
                  {timeValidation.valid ? (
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-emerald-700"
                      aria-hidden
                    />
                  ) : (
                    <CircleAlert
                      className="mt-0.5 size-4 shrink-0 text-red-600"
                      aria-hidden
                    />
                  )}
                  <span>
                    {timeValidation.valid
                      ? `Thời lượng: ${formatDurationVi(
                          timeValidation.durationMinutes
                        )} · Khung giờ hợp lệ và đang trống.`
                      : timeValidation.error}
                  </span>
                </div>
              </div>

              {/* Bước 4: Mục đích sử dụng */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="drawer-purpose"
                    className="cursor-pointer text-sm font-medium text-foreground"
                  >
                    3. Mục đích sử dụng <span className="text-red-600">*</span>
                  </label>
                  <span className="text-xs tabular-nums text-muted">
                    {purpose.length}/{PURPOSE_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="drawer-purpose"
                  rows={3}
                  maxLength={PURPOSE_MAX_LENGTH}
                  value={purpose}
                  onChange={(e) => {
                    setPurpose(e.target.value);
                    if (purposeError) setPurposeError("");
                  }}
                  placeholder="Ví dụ: Đo kiểm mạch khuếch đại bài thí nghiệm số 3..."
                  className={cn(
                    "w-full rounded-xl border bg-surface p-3 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
                    purposeError
                      ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                      : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                  )}
                />
                <p className="min-h-4 text-xs text-red-600">
                  {purposeError || ""}
                </p>
              </div>
            </form>
          )}
        </div>

        {/* Tầng 3: Footer đứng yên ở đáy (chỉ hiện khi đang mở form đặt lịch) */}
        {!confirmedBooking && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button
              variant="secondary"
              onClick={onClose}
              className="min-h-11 md:min-h-10"
            >
              Đóng
            </Button>
            {isAvailable && (
              <Button
                type="submit"
                form="quick-book-form"
                variant="primary"
                disabled={!timeValidation.valid}
                isLoading={submitting}
                className="min-h-11 md:min-h-10"
              >
                Xác nhận đặt lịch
              </Button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
