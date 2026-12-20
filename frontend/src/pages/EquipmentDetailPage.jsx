import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  LoaderCircle,
  MapPin,
  Wrench,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getEquipmentBusySlotsApi,
  getEquipmentByIdApi,
} from "../services/equipmentService";
import { createBookingApi } from "../services/bookingService";
import EquipmentStatusBadge from "../components/equipment/EquipmentStatusBadge";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import HorizontalScrollStrip from "../components/common/HorizontalScrollStrip";
import {
  MAX_ADVANCE_DAYS,
  MAX_DURATION_HOURS,
  MAX_DURATION_MINUTES,
  PURPOSE_MAX_LENGTH,
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  addDays,
  addHoursToTimeStr,
  buildBookableDays,
  formatDateVi,
  formatDurationVi,
  formatShortDayMonthVi,
  formatTimeRangeVi,
  formatWeekdayShortVi,
  getBusySlotsForDate,
  getDefaultBookingDraft,
  parseLocalDateTime,
  startOfLocalDay,
  toLocalDateKey,
  toLocalIsoDateTime,
  toLocalTimeKey,
  validateBookingWindow,
} from "../utils/bookingTime";
import { cn } from "../utils/cn";

const HOUR_ROW_HEIGHT = 48; // 48px mỗi giờ -> 14 giờ = 672px
const STEP_MINUTES = 30;
const TIMELINE_HOURS = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR },
  (_, idx) => TIMELINE_START_HOUR + idx
);

function pad2(n) {
  return String(n).padStart(2, "0");
}

function minutesToTimeStr(totalMins) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

// Tính vị trí top (px) và chiều cao (px) của một khối thời gian trên cột ngày (07:00 -> 21:00)
function computeTimelineBlockGeometry(dateStr, startIso, endIso) {
  const dayOpen = parseLocalDateTime(
    `${dateStr}T${pad2(TIMELINE_START_HOUR)}:00:00`
  );
  const dayClose = parseLocalDateTime(
    `${dateStr}T${pad2(TIMELINE_END_HOUR)}:00:00`
  );

  const rawStart = parseLocalDateTime(startIso);
  const rawEnd = parseLocalDateTime(endIso);

  const clampedStart = rawStart < dayOpen ? dayOpen : rawStart;
  const clampedEnd = rawEnd > dayClose ? dayClose : rawEnd;

  if (clampedEnd <= clampedStart) return null;

  const offsetMins = (clampedStart.getTime() - dayOpen.getTime()) / 60000;
  const durationMins = (clampedEnd.getTime() - clampedStart.getTime()) / 60000;

  return {
    top: (offsetMins / 60) * HOUR_ROW_HEIGHT,
    height: Math.max((durationMins / 60) * HOUR_ROW_HEIGHT, 22),
  };
}

export default function EquipmentDetailPage() {
  const { equipmentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isManager } = useAuth();

  const [equipment, setEquipment] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loadingEquipment, setLoadingEquipment] = useState(true);
  const [pageError, setPageError] = useState("");

  const [busySlots, setBusySlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);

  const todayStart = useMemo(() => startOfLocalDay(new Date()), []);
  const todayKey = useMemo(() => toLocalDateKey(todayStart), [todayStart]);
  const maxDateKey = useMemo(
    () => toLocalDateKey(addDays(todayStart, MAX_ADVANCE_DAYS)),
    [todayStart]
  );
  const bookableDays = useMemo(() => buildBookableDays(new Date()), []);

  const initialSelection = useMemo(() => {
    const draft = getDefaultBookingDraft(new Date());
    const paramDate = searchParams.get("date");
    const paramHourRaw = searchParams.get("hour");
    const paramStart = searchParams.get("start");
    const paramEnd = searchParams.get("end");

    let nextDate = draft.dateStr;
    let nextStart = draft.startTimeStr;
    let nextEnd = draft.endTimeStr;
    let nextOffset = 0;

    if (paramDate && paramDate >= todayKey && paramDate <= maxDateKey) {
      nextDate = paramDate;
      const target = parseLocalDateTime(`${paramDate}T00:00:00`);
      const diffDays = Math.round(
        (target.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000)
      );
      if (diffDays >= 7) {
        nextOffset = Math.min(MAX_ADVANCE_DAYS - 6, Math.max(0, diffDays - 3));
      }

      if (
        paramStart &&
        paramEnd &&
        /^\d{2}:\d{2}$/.test(paramStart) &&
        /^\d{2}:\d{2}$/.test(paramEnd)
      ) {
        nextStart = paramStart;
        nextEnd = paramEnd;
      } else if (paramHourRaw !== null && paramHourRaw !== "") {
        const parsedHour = Number(paramHourRaw);
        if (
          Number.isInteger(parsedHour) &&
          parsedHour >= TIMELINE_START_HOUR &&
          parsedHour < TIMELINE_END_HOUR
        ) {
          nextStart = `${pad2(parsedHour)}:00`;
          nextEnd = `${pad2(Math.min(parsedHour + 2, TIMELINE_END_HOUR))}:00`;
        }
      } else if (paramDate !== draft.dateStr) {
        nextStart = "08:00";
        nextEnd = "10:00";
      }
    }

    return {
      dateStr: nextDate,
      startTimeStr: nextStart,
      endTimeStr: nextEnd,
      dayOffset: nextOffset,
    };
  }, [todayStart, todayKey, maxDateKey]);

  // Điều hướng cửa sổ 7 ngày trên lưới (dayOffset từ 0 đến 8 để phủ trọn 0..+14 ngày)
  const [dayOffset, setDayOffset] = useState(initialSelection.dayOffset);

  // State biểu mẫu đặt lịch ở cột phải
  const [dateStr, setDateStr] = useState(initialSelection.dateStr);
  const [startTimeStr, setStartTimeStr] = useState(
    initialSelection.startTimeStr
  );
  const [endTimeStr, setEndTimeStr] = useState(initialSelection.endTimeStr);
  const [purpose, setPurpose] = useState("");
  const [purposeError, setPurposeError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastCreatedBooking, setLastCreatedBooking] = useState(null);

  const hasUserEditedTimeRef = useRef(false);
  const initialBusyCheckDoneRef = useRef(false);
  const columnRefs = useRef({});
  const [dragState, setDragState] = useState(null);
  const dragStateRef = useRef(null);

  const visibleWeekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(todayStart, dayOffset + i);
      const key = toLocalDateKey(d);
      return {
        date: d,
        dateKey: key,
        weekdayShort: formatWeekdayShortVi(d),
        dayNumber: pad2(d.getDate()),
        shortDayMonth: formatShortDayMonthVi(d),
        isToday: key === todayKey,
        isBeyondLimit: dayOffset + i > MAX_ADVANCE_DAYS,
      };
    });
  }, [todayStart, dayOffset, todayKey]);

  const loadBusySlots = async (id, { checkInitialConflict = false } = {}) => {
    setLoadingSlots(true);
    try {
      const fromIso = `${todayKey}T00:00:00`;
      const toIso = `${toLocalDateKey(
        addDays(todayStart, MAX_ADVANCE_DAYS + 1)
      )}T23:59:59`;
      const slots = await getEquipmentBusySlotsApi(id, {
        from: fromIso,
        to: toIso,
      });
      setBusySlots(slots);

      if (
        checkInitialConflict &&
        !initialBusyCheckDoneRef.current &&
        !hasUserEditedTimeRef.current
      ) {
        initialBusyCheckDoneRef.current = true;
        if (startTimeStr && endTimeStr) {
          const check = validateBookingWindow({
            dateStr,
            startTimeStr,
            endTimeStr,
            busySlots: slots,
            now: new Date(),
          });
          if (!check.valid) {
            setStartTimeStr("");
            setEndTimeStr("");
          }
        }
      }
    } catch {
      // Giữ danh sách cũ nếu mạng chập chờn
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    let active = true;
    hasUserEditedTimeRef.current = false;
    initialBusyCheckDoneRef.current = false;

    const loadAll = async () => {
      setLoadingEquipment(true);
      setNotFound(false);
      setPageError("");

      try {
        const eq = await getEquipmentByIdApi(equipmentId);
        if (!active) return;
        setEquipment(eq);
        await loadBusySlots(equipmentId, { checkInitialConflict: true });
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 404 || err.response?.status === 400) {
          setNotFound(true);
        } else {
          setPageError(
            err.response?.data?.message ||
              "Không thể tải thông tin chi tiết thiết bị."
          );
        }
      } finally {
        if (active) setLoadingEquipment(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, [equipmentId]);

  // Khi người dùng đổi ngày trong ô input ngày -> tự trượt cửa sổ 7 ngày để ngày đó hiện trên lưới
  const syncGridWindowToDate = (nextDateStr) => {
    if (!nextDateStr) return;
    const target = parseLocalDateTime(`${nextDateStr}T00:00:00`);
    const diffDays = Math.round(
      (target.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000)
    );
    if (diffDays < 0 || diffDays > MAX_ADVANCE_DAYS) return;

    if (diffDays < dayOffset) {
      setDayOffset(Math.max(0, diffDays));
    } else if (diffDays >= dayOffset + 7) {
      setDayOffset(Math.min(MAX_ADVANCE_DAYS - 6, diffDays - 3));
    }
  };

  // Bấm vào 1 ô giờ trống trên lưới -> điền thông minh Ngày + Giờ bắt đầu + Giờ kết thúc (tự né busySlot kế tiếp)
  const handleSelectCellOnTimeline = (targetDateKey, hour) => {
    if (equipment?.status !== "AVAILABLE") return;

    const now = new Date();
    let candidateStart = parseLocalDateTime(
      `${targetDateKey}T${pad2(hour)}:00:00`
    );

    // Nếu bấm vào chính giờ hiện tại của hôm nay (vd bây giờ 09:10 bấm ô 09:00) -> đẩy lên 09:30
    if (candidateStart <= now) {
      const rounded = new Date(now.getTime());
      rounded.setSeconds(0, 0);
      rounded.setMinutes(rounded.getMinutes() < 30 ? 30 : 60);
      if (toLocalDateKey(rounded) !== targetDateKey) return;
      candidateStart = rounded;
    }

    // Mặc định chọn 2 giờ, nhưng nếu vướng ca bận phía sau thì co lại sát mép ca bận đó
    let candidateEnd = new Date(candidateStart.getTime() + 120 * 60000);
    const dayClose = parseLocalDateTime(
      `${targetDateKey}T${pad2(TIMELINE_END_HOUR)}:00:00`
    );
    if (candidateEnd > dayClose) {
      candidateEnd = dayClose;
    }

    const daySlots = getBusySlotsForDate(targetDateKey, busySlots);
    for (const slot of daySlots) {
      const sStart = parseLocalDateTime(slot.startTime);
      const sEnd = parseLocalDateTime(slot.endTime);
      // Nếu điểm bắt đầu nằm lọt giữa ca đã đặt -> bỏ qua
      if (candidateStart >= sStart && candidateStart < sEnd) {
        return;
      }
      if (sStart > candidateStart && sStart < candidateEnd) {
        candidateEnd = sStart;
      }
    }

    if (candidateEnd <= candidateStart) return;

    hasUserEditedTimeRef.current = true;
    setDateStr(targetDateKey);
    setStartTimeStr(toLocalTimeKey(candidateStart));
    setEndTimeStr(toLocalTimeKey(candidateEnd));
    setSubmitError("");
    setLastCreatedBooking(null);
  };

  const handleColumnPointerDown = (event, day) => {
    if (equipment?.status !== "AVAILABLE" || day.isBeyondLimit) return;
    if (event.button !== 0) return;
    if (event.target.closest('[data-busy-slot="true"]')) return;

    const colEl = columnRefs.current[day.dateKey];
    if (!colEl) return;

    const rect = colEl.getBoundingClientRect();
    const offsetY = Math.max(0, Math.min(event.clientY - rect.top, rect.height));
    const rawMins =
      TIMELINE_START_HOUR * 60 + (offsetY / HOUR_ROW_HEIGHT) * 60;
    const minStartMins = TIMELINE_START_HOUR * 60;
    const maxStartMins = TIMELINE_END_HOUR * 60 - STEP_MINUTES;
    const snapped = Math.max(
      minStartMins,
      Math.min(maxStartMins, Math.floor(rawMins / STEP_MINUTES) * STEP_MINUTES)
    );

    const now = new Date();
    if (day.isToday) {
      const slotEnd = parseLocalDateTime(
        `${day.dateKey}T${minutesToTimeStr(snapped + STEP_MINUTES)}:00`
      );
      if (slotEnd <= now) return;
    }

    const candidateStart = parseLocalDateTime(
      `${day.dateKey}T${minutesToTimeStr(snapped)}:00`
    );
    const daySlots = getBusySlotsForDate(day.dateKey, busySlots);
    const insideBusy = daySlots.some((slot) => {
      const sStart = parseLocalDateTime(slot.startTime);
      const sEnd = parseLocalDateTime(slot.endTime);
      return candidateStart >= sStart && candidateStart < sEnd;
    });
    if (insideBusy) return;

    const nextDrag = {
      dateKey: day.dateKey,
      anchorMins: snapped,
      anchorEndMins: snapped + STEP_MINUTES,
      startMins: snapped,
      endMins: snapped + STEP_MINUTES,
      startClientY: event.clientY,
      moved: false,
    };
    dragStateRef.current = nextDrag;
    setDragState(nextDrag);
  };

  useEffect(() => {
    if (!dragState) return undefined;

    const handlePointerMove = (event) => {
      const current = dragStateRef.current;
      if (!current) return;

      const colEl = columnRefs.current[current.dateKey];
      if (!colEl) return;

      const rect = colEl.getBoundingClientRect();
      const offsetY = Math.max(0, Math.min(event.clientY - rect.top, rect.height));
      const rawMins =
        TIMELINE_START_HOUR * 60 + (offsetY / HOUR_ROW_HEIGHT) * 60;

      const moved =
        current.moved || Math.abs(event.clientY - current.startClientY) >= 6;

      let nextStart = current.anchorMins;
      let nextEnd = current.anchorEndMins;

      if (rawMins >= current.anchorMins) {
        const maxEnd = Math.min(
          TIMELINE_END_HOUR * 60,
          current.anchorMins + MAX_DURATION_MINUTES
        );
        const ceilMins = Math.ceil(rawMins / STEP_MINUTES) * STEP_MINUTES;
        nextEnd = Math.max(
          current.anchorMins + STEP_MINUTES,
          Math.min(maxEnd, ceilMins)
        );
      } else {
        const minAllowedStart = Math.max(
          TIMELINE_START_HOUR * 60,
          current.anchorEndMins - MAX_DURATION_MINUTES
        );
        let floorMins = Math.floor(rawMins / STEP_MINUTES) * STEP_MINUTES;
        if (current.dateKey === todayKey) {
          const now = new Date();
          const nowMins = now.getHours() * 60 + now.getMinutes();
          const futureSnap = Math.ceil((nowMins + 1) / STEP_MINUTES) * STEP_MINUTES;
          floorMins = Math.max(floorMins, futureSnap);
        }
        nextStart = Math.max(
          minAllowedStart,
          Math.min(current.anchorMins, floorMins)
        );
      }

      const updated = {
        ...current,
        startMins: nextStart,
        endMins: nextEnd,
        moved,
      };
      dragStateRef.current = updated;
      setDragState(updated);

      if (moved) {
        hasUserEditedTimeRef.current = true;
        setDateStr(current.dateKey);
        setStartTimeStr(minutesToTimeStr(nextStart));
        setEndTimeStr(minutesToTimeStr(nextEnd));
        setSubmitError("");
        setLastCreatedBooking(null);
      }
    };

    const handlePointerUp = () => {
      const current = dragStateRef.current;
      dragStateRef.current = null;
      setDragState(null);
      if (!current) return;

      if (!current.moved) {
        handleSelectCellOnTimeline(
          current.dateKey,
          Math.floor(current.anchorMins / 60)
        );
      } else {
        hasUserEditedTimeRef.current = true;
        setDateStr(current.dateKey);
        setStartTimeStr(minutesToTimeStr(current.startMins));
        setEndTimeStr(minutesToTimeStr(current.endMins));
        setSubmitError("");
        setLastCreatedBooking(null);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [Boolean(dragState), todayKey, busySlots]);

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

  // Tính vị trí vạch "Bây giờ" trên cột Hôm nay
  const nowLineTop = useMemo(() => {
    const now = new Date();
    const minsFromOpen =
      (now.getHours() - TIMELINE_START_HOUR) * 60 + now.getMinutes();
    const totalTimelineMins = (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 60;
    if (minsFromOpen < 0 || minsFromOpen > totalTimelineMins) return null;
    return (minsFromOpen / 60) * HOUR_ROW_HEIGHT;
  }, [busySlots, dateStr]);

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setPurposeError("");
    setLastCreatedBooking(null);

    const freshCheck = validateBookingWindow({
      dateStr,
      startTimeStr,
      endTimeStr,
      busySlots,
      now: new Date(),
    });

    if (!freshCheck.valid) {
      setSubmitError(freshCheck.error);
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
        equipmentId: Number(equipmentId),
        startTime: toLocalIsoDateTime(dateStr, startTimeStr),
        endTime: toLocalIsoDateTime(dateStr, endTimeStr),
        purpose: cleanPurpose,
      });

      setLastCreatedBooking(created);
      setPurpose("");
      setStartTimeStr("");
      setEndTimeStr("");
      setSubmitError("");
      await loadBusySlots(equipmentId);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Không thể đặt lịch thiết bị. Khung giờ có thể vừa được người khác đặt."
      );
      loadBusySlots(equipmentId);
    } finally {
      setSubmitting(false);
    }
  };

  // Trạng thái 404 trong khung ứng dụng (record-detail.md dòng 47)
  if (!loadingEquipment && notFound) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border-strong bg-surface px-6 py-16 text-center">
        <p className="font-mono text-sm font-semibold text-muted">404</p>
        <h1 className="mt-2 text-xl font-semibold text-foreground">
          Không tìm thấy thiết bị
        </h1>
        <p className="mt-1.5 max-w-md text-sm text-muted text-pretty">
          Thiết bị bạn đang mở không tồn tại hoặc đã bị xóa khỏi danh mục phòng
          thí nghiệm.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Quay lại trang trước
          </Button>
          <Link
            to="/equipments"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden transition-colors hover:bg-primary-hover"
          >
            Về danh mục thiết bị
          </Link>
        </div>
      </div>
    );
  }

  if (loadingEquipment) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="rounded-2xl border border-border-strong bg-surface p-6">
          <div className="h-5 w-32 rounded-md bg-foreground/8" />
          <div className="mt-3 h-7 w-80 max-w-full rounded-md bg-foreground/10" />
          <div className="mt-2 h-4 w-56 rounded-md bg-foreground/8" />
        </div>
        <div className="h-[34rem] rounded-2xl border border-border-strong bg-surface" />
      </div>
    );
  }

  if (pageError) {
    return (
      <Banner
        tone="error"
        title="Không thể mở trang thiết bị"
        description={pageError}
        action={
          <Link
            to="/equipments"
            className="inline-flex h-9 items-center rounded-xl border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-button-hover"
          >
            Về danh sách
          </Link>
        }
      />
    );
  }

  const isAvailable = equipment?.status === "AVAILABLE";
  const rangeStartLabel = visibleWeekDays[0]?.shortDayMonth;
  const rangeEndLabel = formatDateVi(visibleWeekDays[6]?.date);
  const mobileDayBusySlots = getBusySlotsForDate(dateStr, busySlots);

  // Khối nháp lựa chọn trên lưới tuần
  const draftGeometry =
    isAvailable && dateStr && startTimeStr && endTimeStr
      ? computeTimelineBlockGeometry(
          dateStr,
          toLocalIsoDateTime(dateStr, startTimeStr),
          toLocalIsoDateTime(dateStr, endTimeStr)
        )
      : null;

  return (
    <div className="@container space-y-6">
      {/* Đầu trang chi tiết bản ghi (h1 cỡ text-lg theo record-detail.md) */}
      <header className="rounded-2xl border border-border-strong bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-background px-2.5 py-0.5 font-mono text-xs font-medium text-muted">
                {equipment.equipmentCode}
              </span>
              <EquipmentStatusBadge status={equipment.status} />
            </div>

            <h1 className="mt-2.5 text-lg font-semibold text-foreground text-balance">
              {equipment.name}
            </h1>

            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-foreground/80">
              <MapPin className="size-4 shrink-0 text-muted" aria-hidden />
              <span>{equipment.location || "Chưa cập nhật vị trí"}</span>
            </p>

            {equipment.description && (
              <p className="mt-2.5 max-w-[65ch] text-sm text-muted text-pretty">
                {equipment.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
            <Link
              to="/my-bookings"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
            >
              <CalendarCheck2 className="size-4 shrink-0" aria-hidden />
              <span>Lịch đặt của tôi</span>
            </Link>

            {isManager && (
              <Link
                to="/manage/equipments"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
              >
                <Wrench className="size-4 shrink-0" aria-hidden />
                <span>Quản lý thiết bị</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Bố cục 2 cột: Cột chính Trục lịch 7 ngày + Cột phải Form Đặt lịch 22rem */}
      <div className="grid gap-6 @[68rem]:grid-cols-[minmax(0,1fr)_22rem] @[68rem]:items-start">
        {/* CỘT TRÁI: TRỤC THỜI GIAN TRỰC QUAN 7 NGÀY */}
        <section
          aria-label="Lịch trống và bận của thiết bị"
          className="overflow-hidden rounded-2xl border border-border-strong bg-surface"
        >
          {/* Thanh điều hướng tuần: Tên khoảng ngày + [Hôm nay] < > + Chú giải */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {rangeStartLabel} – {rangeEndLabel}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDayOffset(0)}
                  disabled={dayOffset === 0}
                  className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium whitespace-nowrap text-foreground outline-hidden transition-colors hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  aria-label="Xem các ngày trước"
                  disabled={dayOffset === 0}
                  onClick={() => setDayOffset((prev) => Math.max(0, prev - 7))}
                  className="inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Xem các ngày tiếp theo"
                  disabled={dayOffset + 7 > MAX_ADVANCE_DAYS}
                  onClick={() =>
                    setDayOffset((prev) =>
                      Math.min(MAX_ADVANCE_DAYS - 6, prev + 7)
                    )
                  }
                  className="inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              </div>

              {loadingSlots && (
                <LoaderCircle
                  className="size-4 animate-spin text-muted motion-reduce:animate-none"
                  aria-hidden
                />
              )}
            </div>

            {/* Chú giải trạng thái ô lịch */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-primary/40 bg-primary-light" />
                <span>Ca của bạn</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-secondary" />
                <span>Người khác đã đặt</span>
              </span>
              {isAvailable && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm border border-dashed border-primary bg-primary/10" />
                  <span>Đang chọn</span>
                </span>
              )}
            </div>
          </div>

          {/* MÀN RỘNG (từ md): Lưới 7 ngày x 14 giờ (07:00 -> 21:00) */}
          <div
            className={cn(
              "hidden md:block max-h-[38rem] overflow-y-auto",
              dragState && "select-none"
            )}
          >
            {/* Hàng tiêu đề 7 ngày dính đỉnh */}
            <div className="sticky top-0 z-30 grid grid-cols-[3.75rem_repeat(7,minmax(0,1fr))] border-b border-border bg-surface">
              <div className="flex items-center justify-center border-r border-border py-2.5 text-xs font-medium text-muted">
                Giờ
              </div>
              {visibleWeekDays.map((day) => {
                const isSelectedDay = day.dateKey === dateStr;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    disabled={day.isBeyondLimit}
                    onClick={() => {
                      setDateStr(day.dateKey);
                      setSubmitError("");
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center border-r border-border py-2 text-center outline-hidden transition-colors last:border-r-0",
                      isSelectedDay ? "bg-primary/5" : "hover:bg-surface-hover",
                      day.isBeyondLimit && "opacity-45 cursor-not-allowed"
                    )}
                  >
                    <span className="text-xs font-medium text-muted">
                      {day.weekdayShort}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                        day.isToday
                          ? "bg-primary text-primary-foreground"
                          : isSelectedDay
                          ? "inset-ring-1 inset-ring-primary text-primary"
                          : "text-foreground"
                      )}
                    >
                      {day.dayNumber}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Thân lưới giờ */}
            <div className="grid grid-cols-[3.75rem_repeat(7,minmax(0,1fr))]">
              {/* Cột nhãn giờ bên trái */}
              <div className="border-r border-border bg-surface">
                {TIMELINE_HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: `${HOUR_ROW_HEIGHT}px` }}
                    className="flex items-start justify-center border-b border-border pt-1.5 text-xs tabular-nums text-muted last:border-b-0"
                  >
                    {pad2(hour)}:00
                  </div>
                ))}
              </div>

              {/* 7 cột ngày */}
              {visibleWeekDays.map((day) => {
                const daySlots = getBusySlotsForDate(day.dateKey, busySlots);
                const now = new Date();

                return (
                  <div
                    key={day.dateKey}
                    ref={(el) => {
                      columnRefs.current[day.dateKey] = el;
                    }}
                    onPointerDown={(e) => handleColumnPointerDown(e, day)}
                    style={{
                      height: `${TIMELINE_HOURS.length * HOUR_ROW_HEIGHT}px`,
                    }}
                    className={cn(
                      "relative border-r border-border last:border-r-0",
                      isAvailable && !day.isBeyondLimit && "touch-none"
                    )}
                  >
                    {/* Các ô nền 1 giờ bấm hoặc kéo chọn được */}
                    {TIMELINE_HOURS.map((hour) => {
                      const cellEnd = parseLocalDateTime(
                        `${day.dateKey}T${pad2(hour + 1)}:00:00`
                      );
                      const isPastCell = cellEnd <= now;
                      const isSelectable =
                        isAvailable && !isPastCell && !day.isBeyondLimit;

                      return (
                        <div
                          key={hour}
                          title={
                            isSelectable
                              ? `Bấm hoặc kéo thả từ ${pad2(hour)}:00 ngày ${
                                  day.shortDayMonth
                                }`
                              : undefined
                          }
                          style={{ height: `${HOUR_ROW_HEIGHT}px` }}
                          className={cn(
                            "w-full border-b border-border transition-colors last:border-b-0",
                            isSelectable
                              ? "cursor-crosshair hover:bg-primary/5"
                              : "cursor-default bg-foreground/[0.02]"
                          )}
                        />
                      );
                    })}

                    {/* Khối xem trước khoảng giờ đang chọn ở Form */}
                    {draftGeometry && day.dateKey === dateStr && (
                      <div
                        style={{
                          top: `${draftGeometry.top}px`,
                          height: `${draftGeometry.height}px`,
                        }}
                        className={cn(
                          "pointer-events-none absolute inset-x-1 z-10 overflow-hidden rounded-lg border-2 border-dashed px-1.5 py-1 text-xs font-medium",
                          timeValidation.valid
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-red-500 bg-red-500/10 text-red-700"
                        )}
                      >
                        <p className="truncate tabular-nums">
                          {startTimeStr} – {endTimeStr}
                        </p>
                        {draftGeometry.height >= 36 &&
                          timeValidation.durationMinutes > 0 && (
                            <p className="truncate text-[11px] opacity-85">
                              {formatDurationVi(timeValidation.durationMinutes)}
                            </p>
                          )}
                      </div>
                    )}

                    {/* Các khối Busy Slots đã xác nhận trên hệ thống */}
                    {daySlots.map((slot, idx) => {
                      const geo = computeTimelineBlockGeometry(
                        day.dateKey,
                        slot.startTime,
                        slot.endTime
                      );
                      if (!geo) return null;

                      const timeText = formatTimeRangeVi(
                        slot.startTime,
                        slot.endTime
                      );

                      if (slot.mine) {
                        return (
                          <Link
                            key={slot.bookingId || `${slot.startTime}-${idx}`}
                            data-busy-slot="true"
                            to="/my-bookings"
                            title={`Ca của bạn (${timeText}) — Bấm để quản lý`}
                            style={{
                              top: `${geo.top + 1}px`,
                              height: `${Math.max(geo.height - 2, 20)}px`,
                            }}
                            className="absolute inset-x-1 z-20 flex flex-col justify-center overflow-hidden rounded-lg border border-primary/35 bg-primary-light px-1.5 py-0.5 text-xs text-primary outline-hidden transition-opacity hover:opacity-90"
                          >
                            <span className="truncate font-semibold tabular-nums leading-tight">
                              {timeText}
                            </span>
                            {geo.height >= 38 && (
                              <span className="truncate text-[11px] leading-tight">
                                Ca của bạn
                              </span>
                            )}
                          </Link>
                        );
                      }

                      return (
                        <div
                          key={`${slot.startTime}-${idx}`}
                          data-busy-slot="true"
                          title={`Đã có người đặt (${timeText})`}
                          style={{
                            top: `${geo.top + 1}px`,
                            height: `${Math.max(geo.height - 2, 20)}px`,
                          }}
                          className="absolute inset-x-1 z-20 flex flex-col justify-center overflow-hidden rounded-lg border border-border-strong bg-secondary px-1.5 py-0.5 text-xs text-foreground/75"
                        >
                          <span className="truncate font-medium tabular-nums leading-tight">
                            {timeText}
                          </span>
                          {geo.height >= 38 && (
                            <span className="truncate text-[11px] text-muted leading-tight">
                              Đã đặt
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {/* Vạch "Bây giờ" (data-now) nổi trên các khối lịch theo chuẩn calendar.md */}
                    {day.isToday && nowLineTop !== null && (
                      <div
                        data-now="true"
                        style={{ top: `${nowLineTop}px` }}
                        className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                        aria-hidden
                      >
                        <span className="-ml-1 size-2 rounded-full bg-red-500" />
                        <span className="h-px flex-1 bg-red-500" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* MÀN HẸP (< md / Mobile 375px): Dải chọn ngày + Danh sách giờ theo ngày đang chọn */}
          <div className="space-y-4 p-4 md:hidden">
            <HorizontalScrollStrip
              selectedKey={dateStr}
              showSlider={true}
              showArrows={true}
            >
              {bookableDays.map((day) => {
                const isSelected = day.dateKey === dateStr;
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
                        : "border-border-strong bg-surface text-foreground"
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
                  </button>
                );
              })}
            </HorizontalScrollStrip>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">
                Các ca đã đặt ngày {formatDateVi(dateStr)}:
              </p>
              {mobileDayBusySlots.length === 0 ? (
                <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                  Ngày này hiện đang trống cả ngày — bạn có thể chọn giờ ở biểu
                  mẫu bên dưới.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {mobileDayBusySlots.map((slot, idx) => (
                    <div
                      key={slot.bookingId || `${slot.startTime}-${idx}`}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium tabular-nums",
                        slot.mine
                          ? "bg-primary-light text-primary"
                          : "bg-secondary text-foreground/80"
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0" aria-hidden />
                        {formatTimeRangeVi(slot.startTime, slot.endTime)}
                      </span>
                      <span>{slot.mine ? "Ca của bạn" : "Đã có người đặt"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* CỘT PHẢI: BIỂU MẪU ĐẶT LỊCH GHIM CỐ ĐỊNH */}
        <aside className="rounded-2xl border border-border-strong bg-surface p-5 @[68rem]:sticky @[68rem]:top-20">
          <h2 className="text-base font-semibold text-foreground">
            Đặt lịch sử dụng thiết bị
          </h2>
          <p className="mt-1 text-xs text-muted">
            Bấm hoặc kéo thả trực tiếp trên lưới lịch để chọn khung giờ, hoặc
            chỉnh giờ cụ thể bên dưới.
          </p>

          {lastCreatedBooking && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs">
              <div className="flex items-start gap-2">
                <CalendarCheck2
                  className="mt-0.5 size-4 shrink-0 text-emerald-700"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-emerald-800">
                    Đã xác nhận ca #{lastCreatedBooking.id}
                  </p>
                  <p className="mt-0.5 tabular-nums text-foreground/80">
                    {formatDateVi(lastCreatedBooking.startTime)} ·{" "}
                    {formatTimeRangeVi(
                      lastCreatedBooking.startTime,
                      lastCreatedBooking.endTime
                    )}
                  </p>
                  <Link
                    to="/my-bookings"
                    className="mt-1.5 inline-block font-medium text-primary hover:underline"
                  >
                    Quản lý trong Lịch của tôi
                  </Link>
                </div>
              </div>
            </div>
          )}

          {!isAvailable ? (
            <Banner
              tone="warning"
              title="Tạm ngừng nhận đặt lịch"
              description="Thiết bị hiện ở trạng thái ngừng nhận đặt mới. Vui lòng chọn thiết bị khác đang sẵn sàng."
              className="mt-4"
            />
          ) : (
            <form
              onSubmit={handleSubmitBooking}
              noValidate
              className="mt-4 space-y-4"
            >
              {submitError && (
                <Banner tone="error" description={submitError} />
              )}

              {/* Ngày sử dụng */}
              <div className="space-y-1.5">
                <label
                  htmlFor="detail-book-date"
                  className="block cursor-pointer text-sm font-medium text-foreground"
                >
                  Ngày sử dụng <span className="text-red-600">*</span>
                </label>
                <input
                  id="detail-book-date"
                  type="date"
                  min={todayKey}
                  max={maxDateKey}
                  value={dateStr}
                  onChange={(e) => {
                    const val = e.target.value;
                    hasUserEditedTimeRef.current = true;
                    setDateStr(val);
                    syncGridWindowToDate(val);
                    setSubmitError("");
                    setLastCreatedBooking(null);
                  }}
                  className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 text-base text-foreground tabular-nums outline-hidden transition-colors focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
                />
              </div>

              {/* Giờ bắt đầu & Kết thúc */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="detail-start-time"
                    className="block cursor-pointer text-sm font-medium text-foreground"
                  >
                    Bắt đầu
                  </label>
                  <input
                    id="detail-start-time"
                    type="time"
                    step="900"
                    value={startTimeStr}
                    onChange={(e) => {
                      hasUserEditedTimeRef.current = true;
                      setStartTimeStr(e.target.value);
                      setSubmitError("");
                      setLastCreatedBooking(null);
                    }}
                    className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground tabular-nums outline-hidden transition-colors focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="detail-end-time"
                    className="block cursor-pointer text-sm font-medium text-foreground"
                  >
                    Kết thúc
                  </label>
                  <input
                    id="detail-end-time"
                    type="time"
                    step="900"
                    value={endTimeStr}
                    onChange={(e) => {
                      hasUserEditedTimeRef.current = true;
                      setEndTimeStr(e.target.value);
                      setSubmitError("");
                      setLastCreatedBooking(null);
                    }}
                    className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground tabular-nums outline-hidden transition-colors focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm"
                  />
                </div>
              </div>

              {/* Chọn nhanh thời lượng */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[1, 2, 3, 4].map((h) => (
                  <button
                    key={h}
                    type="button"
                    disabled={!startTimeStr}
                    onClick={() => {
                      const nextEnd = addHoursToTimeStr(startTimeStr, h);
                      if (nextEnd) {
                        hasUserEditedTimeRef.current = true;
                        setEndTimeStr(nextEnd);
                        setSubmitError("");
                        setLastCreatedBooking(null);
                      }
                    }}
                    className="inline-flex h-7 items-center rounded-full bg-foreground/5 px-2.5 text-xs font-medium text-foreground/75 outline-hidden transition-colors hover:bg-foreground/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    +{h} giờ
                  </button>
                ))}
              </div>

              {/* Hộp kiểm tra quy tắc thời gian thực */}
              {!dateStr || !startTimeStr || !endTimeStr ? (
                <div className="flex items-start gap-2 rounded-xl border border-border-strong bg-background/60 px-3 py-2.5 text-xs text-muted">
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    Bấm hoặc kéo thả trực tiếp trên lưới lịch để chọn khung giờ
                    sử dụng.
                  </span>
                </div>
              ) : (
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
                        )} (Tối đa ${MAX_DURATION_HOURS} giờ · Đang trống)`
                      : timeValidation.error}
                  </span>
                </div>
              )}

              {/* Mục đích sử dụng */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="detail-purpose"
                    className="cursor-pointer text-sm font-medium text-foreground"
                  >
                    Mục đích sử dụng <span className="text-red-600">*</span>
                  </label>
                  <span className="text-xs tabular-nums text-muted">
                    {purpose.length}/{PURPOSE_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="detail-purpose"
                  rows={3}
                  maxLength={PURPOSE_MAX_LENGTH}
                  value={purpose}
                  onChange={(e) => {
                    setPurpose(e.target.value);
                    if (purposeError) setPurposeError("");
                  }}
                  placeholder="Nhập nội dung thí nghiệm hoặc mục đích mượn máy..."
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

              <Button
                type="submit"
                variant="primary"
                disabled={
                  !dateStr ||
                  !startTimeStr ||
                  !endTimeStr ||
                  !timeValidation.valid
                }
                isLoading={submitting}
                className="w-full min-h-11 md:min-h-10"
              >
                Xác nhận đặt thiết bị
              </Button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
