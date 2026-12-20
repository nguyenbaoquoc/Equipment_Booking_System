import { useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import {
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  addDays,
  classifyBookingPhase,
  formatDateVi,
  formatShortDayMonthVi,
  formatTimeRangeVi,
  formatWeekdayShortVi,
  parseLocalDateTime,
  startOfLocalDay,
  toLocalDateKey,
} from "../../utils/bookingTime";
import { cn } from "../../utils/cn";

const TIMELINE_HOURS = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR },
  (_, idx) => TIMELINE_START_HOUR + idx
);

const PHASE_BLOCK_STYLES = {
  UPCOMING:
    "border-primary/35 bg-primary-light text-primary hover:border-primary/60",
  ONGOING:
    "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-400 dark:bg-amber-500/15 dark:text-orange-300",
  PAST: "border-border-strong bg-secondary text-foreground/80 hover:border-foreground/30",
  CANCELLED:
    "border-rose-200 bg-rose-500/10 text-rose-700 line-through opacity-75 hover:opacity-100 dark:border-rose-500/30 dark:text-rose-400",
};

const PHASE_FILTER_ITEMS = [
  {
    value: "UPCOMING",
    label: "Đã xác nhận",
    activeClass: "border-primary/40 bg-primary-light text-primary",
    checkClass: "border-primary bg-primary text-primary-foreground",
  },
  {
    value: "ONGOING",
    label: "Đang diễn ra",
    activeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-orange-300",
    checkClass: "border-amber-600 bg-amber-600 text-white",
  },
  {
    value: "PAST",
    label: "Đã hoàn tất",
    activeClass: "border-border-strong bg-secondary text-foreground",
    checkClass: "border-zinc-500 bg-zinc-500 text-white",
  },
  {
    value: "CANCELLED",
    label: "Đã hủy",
    activeClass:
      "border-rose-200 bg-rose-500/10 text-rose-700 dark:border-rose-500/30 dark:text-rose-400",
    checkClass: "border-rose-600 bg-rose-600 text-white",
  },
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatHoursCompact(totalMinutes) {
  if (!totalMinutes || totalMinutes <= 0) return "0g";
  const hours = totalMinutes / 60;
  return Number.isInteger(hours) ? `${hours}g` : `${hours.toFixed(1)}g`;
}

export default function MyBookingsScheduleBoard({
  equipments = [],
  bookings = [],
  loading = false,
  onSelectEquipment,
  onSelectBooking,
}) {
  const [viewMode, setViewMode] = useState("WEEK"); // "WEEK" | "DAY"
  const [anchorDate, setAnchorDate] = useState(() =>
    startOfLocalDay(new Date())
  );
  const [equipmentQuery, setEquipmentQuery] = useState("");
  const [onlyBooked, setOnlyBooked] = useState(true);
  const [visiblePhases, setVisiblePhases] = useState({
    UPCOMING: true,
    ONGOING: true,
    PAST: true,
    CANCELLED: true,
  });

  const togglePhase = (phase) => {
    setVisiblePhases((prev) => ({
      ...prev,
      [phase]: !prev[phase],
    }));
  };

  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) =>
      Boolean(visiblePhases[classifyBookingPhase(b)])
    );
  }, [bookings, visiblePhases]);

  // 7 ngày hiển thị trong chế độ Tuần (và cũng dùng cho biểu đồ chi tiết 7 ngày)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(anchorDate, i);
      const key = toLocalDateKey(d);
      return {
        date: d,
        dateKey: key,
        weekdayShort: formatWeekdayShortVi(d),
        dayNumber: pad2(d.getDate()),
        shortDayMonth: formatShortDayMonthVi(d),
        isToday: key === todayKey,
      };
    });
  }, [anchorDate, todayKey]);

  const activeDayKey = useMemo(() => toLocalDateKey(anchorDate), [anchorDate]);

  // Tập equipmentId mà user có ít nhất 1 lịch đặt (để giữ ổn định bộ lọc "Đã đặt")
  const allBookedEquipmentIds = useMemo(() => {
    const set = new Set();
    for (const b of bookings) {
      if (b.equipmentId) set.add(b.equipmentId);
    }
    return set;
  }, [bookings]);

  // Gom danh sách lượt đặt đang hiển thị theo equipmentId
  const bookingsByEquipment = useMemo(() => {
    const map = new Map();
    for (const b of filteredBookings) {
      if (!b.equipmentId) continue;
      if (!map.has(b.equipmentId)) {
        map.set(b.equipmentId, []);
      }
      map.get(b.equipmentId).push(b);
    }
    return map;
  }, [filteredBookings]);

  // Danh sách thiết bị hiển thị ở cột trái (lọc theo từ khóa và tùy chọn "Đã đặt")
  const filteredEquipments = useMemo(() => {
    const cleanQuery = equipmentQuery.trim().toLocaleLowerCase("vi");
    return equipments.filter((eq) => {
      if (onlyBooked && !allBookedEquipmentIds.has(eq.id)) {
        return false;
      }
      if (!cleanQuery) return true;
      const hay = `${eq.equipmentCode || ""} ${eq.name || ""} ${
        eq.location || ""
      }`.toLocaleLowerCase("vi");
      return hay.includes(cleanQuery);
    });
  }, [equipments, equipmentQuery, onlyBooked, allBookedEquipmentIds]);

  // Dữ liệu biểu đồ chi tiết lượt đặt theo từng ngày trong cửa sổ 7 ngày
  const dailyChartStats = useMemo(() => {
    const now = new Date();
    const items = weekDays.map((day) => {
      const dayStart = parseLocalDateTime(`${day.dateKey}T00:00:00`);
      const dayEnd = parseLocalDateTime(`${day.dateKey}T23:59:59`);

      let activeCount = 0;
      let cancelledCount = 0;
      let totalMinutes = 0;

      for (const b of filteredBookings) {
        const s = parseLocalDateTime(b.startTime);
        const e = parseLocalDateTime(b.endTime);
        if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) continue;
        if (s < dayEnd && dayStart < e) {
          const phase = classifyBookingPhase(b, now);
          if (phase === "CANCELLED") {
            cancelledCount += 1;
          } else {
            activeCount += 1;
            const overlapStart = s < dayStart ? dayStart : s;
            const overlapEnd = e > dayEnd ? dayEnd : e;
            totalMinutes += Math.max(
              0,
              Math.round((overlapEnd.getTime() - overlapStart.getTime()) / 60000)
            );
          }
        }
      }

      return {
        ...day,
        activeCount,
        cancelledCount,
        totalCount: activeCount + cancelledCount,
        totalMinutes,
      };
    });

    const maxMinutes = Math.max(60, ...items.map((x) => x.totalMinutes));
    const maxCount = Math.max(1, ...items.map((x) => x.activeCount));
    const totalWeekBookings = items.reduce((sum, x) => sum + x.activeCount, 0);
    const totalWeekMinutes = items.reduce((sum, x) => sum + x.totalMinutes, 0);

    return {
      items,
      maxMinutes,
      maxCount,
      totalWeekBookings,
      totalWeekMinutes,
    };
  }, [weekDays, filteredBookings]);

  const handleNavigate = (direction) => {
    const step = viewMode === "WEEK" ? 7 : 1;
    setAnchorDate((prev) => addDays(prev, direction * step));
  };

  const rangeTitle =
    viewMode === "WEEK"
      ? `${weekDays[0]?.shortDayMonth} – ${formatDateVi(weekDays[6]?.date)}`
      : `${formatWeekdayShortVi(anchorDate)}, ${formatDateVi(anchorDate)}`;

  return (
    <section
      aria-label="Biểu đồ và bảng lịch đặt theo thiết bị"
      className="overflow-hidden rounded-2xl border border-border-strong bg-surface"
    >
      {/* Thanh tiêu đề & điều hướng */}
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 shrink-0 text-primary" aria-hidden />
            <h2 className="text-sm font-semibold text-foreground">
              Lịch đặt & Biểu đồ sử dụng
            </h2>
          </div>

          <span className="hidden h-4 w-px bg-border-strong sm:inline-block" />

          <span className="text-sm font-medium tabular-nums text-foreground">
            {rangeTitle}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAnchorDate(startOfLocalDay(new Date()))}
              disabled={activeDayKey === todayKey}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label={viewMode === "WEEK" ? "Tuần trước" : "Ngày trước"}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label={viewMode === "WEEK" ? "Tuần sau" : "Ngày sau"}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Bộ lọc tích chọn trạng thái lịch đặt */}
          <div
            role="group"
            aria-label="Lọc hiển thị theo trạng thái lịch đặt"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PHASE_FILTER_ITEMS.map((item) => {
              const isChecked = Boolean(visiblePhases[item.value]);
              return (
                <button
                  key={item.value}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => togglePhase(item.value)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium outline-hidden transition-colors",
                    isChecked
                      ? item.activeClass
                      : "border-border-strong bg-surface text-muted opacity-60 hover:opacity-90"
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-3.5 items-center justify-center rounded border",
                      isChecked
                        ? item.checkClass
                        : "border-border-strong bg-background"
                    )}
                    aria-hidden
                  >
                    {isChecked && <Check className="size-2.5 stroke-[3]" />}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Chuyển chế độ Tuần / Ngày */}
          <div
            role="group"
            aria-label="Chế độ xem lịch"
            className="inline-flex rounded-xl bg-background p-0.5 shadow-[var(--shadow-segment-track)]"
          >
            {[
              { value: "WEEK", label: "Tuần" },
              { value: "DAY", label: "Ngày" },
            ].map((item) => {
              const active = viewMode === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setViewMode(item.value)}
                  className={cn(
                    "h-7 rounded-lg px-3 text-xs font-medium outline-hidden transition-colors",
                    active
                      ? "bg-surface text-foreground shadow-[var(--shadow-segment-thumb)]"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Khu vực Biểu đồ chi tiết lượt đặt bên phải & Bộ lọc thiết bị bên trái */}
      <div className="grid border-b border-border lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Ô trái: Tìm kiếm & lọc danh sách thiết bị */}
        <div className="flex flex-col justify-between gap-2.5 border-b border-border bg-background/40 p-3.5 lg:border-r lg:border-b-0">
          <div>
            <p className="text-xs font-semibold text-foreground">
              Danh sách thiết bị ({filteredEquipments.length})
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              Bấm vào thiết bị hoặc ô trống trên bảng để xem chi tiết.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute inset-y-0 left-2.5 my-auto size-3.5 text-muted"
                aria-hidden
              />
              <input
                type="search"
                value={equipmentQuery}
                onChange={(e) => setEquipmentQuery(e.target.value)}
                placeholder="Lọc mã, tên máy..."
                aria-label="Lọc danh sách thiết bị"
                className="h-8 w-full rounded-lg border border-border-strong bg-surface pl-8 pr-7 text-xs text-foreground outline-hidden transition-colors placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus [&::-webkit-search-cancel-button]:appearance-none"
              />
              {equipmentQuery && (
                <button
                  type="button"
                  onClick={() => setEquipmentQuery("")}
                  aria-label="Xóa lọc thiết bị"
                  className="absolute inset-y-0 right-1 my-auto flex size-6 items-center justify-center rounded text-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Lọc thiết bị đã đặt"
              className="inline-flex shrink-0 rounded-lg bg-surface p-0.5 shadow-[var(--shadow-segment-track)]"
            >
              <button
                type="button"
                aria-pressed={onlyBooked}
                onClick={() => setOnlyBooked(true)}
                className={cn(
                  "h-7 rounded-md px-2 text-xs font-medium outline-hidden transition-colors",
                  onlyBooked
                    ? "bg-primary-light text-primary"
                    : "text-muted hover:text-foreground"
                )}
              >
                Đã đặt
              </button>
              <button
                type="button"
                aria-pressed={!onlyBooked}
                onClick={() => setOnlyBooked(false)}
                className={cn(
                  "h-7 rounded-md px-2 text-xs font-medium outline-hidden transition-colors",
                  !onlyBooked
                    ? "bg-primary-light text-primary"
                    : "text-muted hover:text-foreground"
                )}
              >
                Tất cả
              </button>
            </div>
          </div>
        </div>

        {/* Ô phải: Biểu đồ chi tiết lượt đặt 7 ngày */}
        <div className="p-3.5 sm:px-5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              Biểu đồ chi tiết lượt đặt (7 ngày)
            </span>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="text-foreground">
                <strong className="font-semibold">
                  {dailyChartStats.totalWeekBookings}
                </strong>{" "}
                <span className="text-muted">ca hiệu lực</span>
              </span>
              <span className="text-foreground">
                <strong className="font-semibold">
                  {formatHoursCompact(dailyChartStats.totalWeekMinutes)}
                </strong>{" "}
                <span className="text-muted">tổng thời lượng</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {dailyChartStats.items.map((item) => {
              const barPct =
                item.totalMinutes > 0
                  ? Math.max(
                      16,
                      Math.round(
                        (item.totalMinutes / dailyChartStats.maxMinutes) * 100
                      )
                    )
                  : item.cancelledCount > 0
                  ? 12
                  : 0;
              const isSelectedDay =
                viewMode === "DAY" && item.dateKey === activeDayKey;

              return (
                <button
                  key={item.dateKey}
                  type="button"
                  onClick={() => {
                    setAnchorDate(item.date);
                    setViewMode("DAY");
                  }}
                  title={`${item.weekdayShort} ${item.shortDayMonth}: ${
                    item.activeCount
                  } ca (${formatHoursCompact(
                    item.totalMinutes
                  )}) — Bấm để xem chi tiết ngày`}
                  className={cn(
                    "group flex flex-col items-center rounded-xl border px-1.5 py-2 text-center outline-hidden transition-colors",
                    isSelectedDay
                      ? "border-primary bg-primary/5"
                      : "border-transparent hover:border-border-strong hover:bg-surface-hover"
                  )}
                >
                  <span className="text-[11px] font-medium tabular-nums text-foreground">
                    {item.activeCount > 0
                      ? `${item.activeCount} ca`
                      : item.cancelledCount > 0
                      ? `${item.cancelledCount} hủy`
                      : "—"}
                  </span>

                  <div className="mt-1.5 flex h-12 w-full max-w-8 items-end justify-center rounded-md bg-background/80 p-1">
                    {barPct > 0 ? (
                      <div
                        style={{ height: `${barPct}%` }}
                        className={cn(
                          "w-full rounded-sm transition-all",
                          item.activeCount > 0
                            ? "bg-chart-fill group-hover:opacity-90"
                            : "bg-rose-400/60"
                        )}
                      />
                    ) : (
                      <div className="h-0.5 w-full rounded-full bg-border-strong" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "mt-1.5 text-[11px] font-medium tabular-nums",
                      item.isToday ? "text-primary font-semibold" : "text-muted"
                    )}
                  >
                    {item.weekdayShort} {item.dayNumber}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bảng ma trận đồng bộ: Trái = Danh sách thiết bị | Phải = Lưới lịch đặt */}
      {loading ? (
        <div className="space-y-3 p-5 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="grid grid-cols-[14rem_1fr] gap-4">
              <div className="h-12 rounded-xl bg-foreground/8" />
              <div className="h-12 rounded-xl bg-foreground/5" />
            </div>
          ))}
        </div>
      ) : filteredEquipments.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            {onlyBooked && !equipmentQuery.trim()
              ? "Bạn chưa có lượt đặt nào trên các thiết bị"
              : "Không có thiết bị nào khớp bộ lọc"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {onlyBooked
              ? "Chuyển sang xem tất cả thiết bị nếu bạn muốn tìm máy chưa từng đặt."
              : "Thử xóa từ khóa tìm kiếm để xem lại danh sách."}
          </p>
          {onlyBooked && (
            <button
              type="button"
              onClick={() => setOnlyBooked(false)}
              className="mt-3 inline-flex h-8 items-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
            >
              Xem tất cả thiết bị
            </button>
          )}
        </div>
      ) : (
        <div className="max-h-[24rem] overflow-y-auto overflow-x-auto sm:max-h-[26rem]">
          <div
            className={cn(
              viewMode === "WEEK" ? "min-w-[54rem]" : "min-w-[64rem]"
            )}
          >
            {/* Hàng tiêu đề cột dính đỉnh */}
            <div
              className={cn(
                "sticky top-0 z-20 grid border-b border-border bg-surface",
                viewMode === "WEEK"
                  ? "grid-cols-[17rem_repeat(7,minmax(0,1fr))]"
                  : "grid-cols-[17rem_repeat(14,minmax(0,1fr))]"
              )}
            >
              <div className="sticky left-0 z-30 flex items-center border-r border-border bg-surface px-4 py-2.5 text-xs font-semibold text-muted">
                Thiết bị
              </div>

              {viewMode === "WEEK"
                ? weekDays.map((day) => (
                    <div
                      key={day.dateKey}
                      className={cn(
                        "flex flex-col items-center justify-center border-r border-border py-2 text-center last:border-r-0",
                        day.isToday && "bg-primary/5"
                      )}
                    >
                      <span className="text-[11px] font-medium text-muted">
                        {day.weekdayShort}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 text-xs font-semibold tabular-nums",
                          day.isToday ? "text-primary" : "text-foreground"
                        )}
                      >
                        {day.shortDayMonth}
                      </span>
                    </div>
                  ))
                : TIMELINE_HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="flex items-center justify-center border-r border-border py-2.5 text-[11px] font-medium tabular-nums text-muted last:border-r-0"
                    >
                      {pad2(hour)}:00
                    </div>
                  ))}
            </div>

            {/* Các hàng thiết bị */}
            <div className="divide-y divide-border">
              {filteredEquipments.map((equipment) => {
                const eqBookings = bookingsByEquipment.get(equipment.id) || [];
                const isAvailable = equipment.status === "AVAILABLE";

                return (
                  <div
                    key={equipment.id}
                    className={cn(
                      "grid",
                      viewMode === "WEEK"
                        ? "grid-cols-[17rem_repeat(7,minmax(0,1fr))]"
                        : "grid-cols-[17rem_minmax(0,1fr)]"
                    )}
                  >
                    {/* Cột trái: Nút thiết bị (bấm xem chi tiết thiết bị) */}
                    <button
                      type="button"
                      onClick={() => onSelectEquipment?.(equipment, null)}
                      title={`Xem chi tiết ${equipment.name}`}
                      className="sticky left-0 z-10 flex items-center justify-between gap-2.5 border-r border-border bg-surface px-4 py-3 text-left outline-hidden transition-colors hover:bg-surface-hover"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              isAvailable ? "bg-emerald-500" : "bg-zinc-400"
                            )}
                            aria-hidden
                          />
                          <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted">
                            {equipment.equipmentCode}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-foreground">
                          {equipment.name}
                        </p>
                        <p className="truncate text-[11px] text-muted">
                          {equipment.location || "Chưa cập nhật vị trí"}
                        </p>
                      </div>

                      {eqBookings.length > 0 && (
                        <span className="shrink-0 rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary">
                          {eqBookings.length}
                        </span>
                      )}
                    </button>

                    {/* Cột phải: Chế độ Tuần hoặc Ngày */}
                    {viewMode === "WEEK" ? (
                      weekDays.map((day) => {
                        const dayStart = parseLocalDateTime(
                          `${day.dateKey}T00:00:00`
                        );
                        const dayEnd = parseLocalDateTime(
                          `${day.dateKey}T23:59:59`
                        );
                        const cellBookings = eqBookings
                          .filter((b) => {
                            const s = parseLocalDateTime(b.startTime);
                            const e = parseLocalDateTime(b.endTime);
                            return s < dayEnd && dayStart < e;
                          })
                          .sort(
                            (a, b) =>
                              parseLocalDateTime(a.startTime).getTime() -
                              parseLocalDateTime(b.startTime).getTime()
                          );

                        return (
                          <div
                            key={day.dateKey}
                            onClick={() =>
                              onSelectEquipment?.(equipment, {
                                dateKey: day.dateKey,
                              })
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onSelectEquipment?.(equipment, {
                                  dateKey: day.dateKey,
                                });
                              }
                            }}
                            title={`Bấm để xem thông tin ${equipment.name} (${day.shortDayMonth})`}
                            className={cn(
                              "flex min-h-[4.25rem] flex-col justify-center gap-1 border-r border-border p-1.5 outline-hidden transition-colors last:border-r-0 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus",
                              day.isToday && "bg-primary/[0.02]"
                            )}
                          >
                            {cellBookings.map((b) => {
                              const phase = classifyBookingPhase(b);
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectBooking?.(b);
                                  }}
                                  title={`#${b.id} · ${formatTimeRangeVi(
                                    b.startTime,
                                    b.endTime
                                  )} — Bấm để xem chi tiết ca đặt`}
                                  className={cn(
                                    "w-full rounded-md border px-1.5 py-1 text-left text-[11px] font-medium tabular-nums outline-hidden transition-colors",
                                    PHASE_BLOCK_STYLES[phase] ||
                                      PHASE_BLOCK_STYLES.UPCOMING
                                  )}
                                >
                                  <span className="block truncate leading-tight">
                                    {formatTimeRangeVi(b.startTime, b.endTime)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })
                    ) : (
                      /* Chế độ Ngày: 14 ô giờ + thanh Gantt */
                      <div className="relative grid min-h-[4.25rem] grid-cols-14">
                        {TIMELINE_HOURS.map((hour) => (
                          <button
                            key={hour}
                            type="button"
                            onClick={() =>
                              onSelectEquipment?.(equipment, {
                                dateKey: activeDayKey,
                                hour,
                              })
                            }
                            title={`Bấm để xem thông tin ${equipment.name} lúc ${pad2(
                              hour
                            )}:00`}
                            className="h-full border-r border-border outline-hidden transition-colors last:border-r-0 hover:bg-primary/5"
                          />
                        ))}

                        {eqBookings
                          .filter((b) => {
                            const dayStart = parseLocalDateTime(
                              `${activeDayKey}T00:00:00`
                            );
                            const dayEnd = parseLocalDateTime(
                              `${activeDayKey}T23:59:59`
                            );
                            const s = parseLocalDateTime(b.startTime);
                            const e = parseLocalDateTime(b.endTime);
                            return s < dayEnd && dayStart < e;
                          })
                          .map((b) => {
                            const dayOpen = parseLocalDateTime(
                              `${activeDayKey}T${pad2(TIMELINE_START_HOUR)}:00:00`
                            );
                            const dayClose = parseLocalDateTime(
                              `${activeDayKey}T${pad2(TIMELINE_END_HOUR)}:00:00`
                            );
                            const rawStart = parseLocalDateTime(b.startTime);
                            const rawEnd = parseLocalDateTime(b.endTime);
                            const clampedStart =
                              rawStart < dayOpen ? dayOpen : rawStart;
                            const clampedEnd =
                              rawEnd > dayClose ? dayClose : rawEnd;

                            if (clampedEnd <= clampedStart) return null;

                            const totalMins =
                              (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 60;
                            const leftPct =
                              ((clampedStart.getTime() - dayOpen.getTime()) /
                                60000 /
                                totalMins) *
                              100;
                            const widthPct = Math.max(
                              ((clampedEnd.getTime() - clampedStart.getTime()) /
                                60000 /
                                totalMins) *
                                100,
                              4
                            );
                            const phase = classifyBookingPhase(b);

                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectBooking?.(b);
                                }}
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${widthPct}%`,
                                }}
                                title={`#${b.id} · ${formatTimeRangeVi(
                                  b.startTime,
                                  b.endTime
                                )} — ${b.purpose || ""}`}
                                className={cn(
                                  "absolute inset-y-2 z-10 flex items-center overflow-hidden rounded-lg border px-2 text-left text-[11px] font-medium tabular-nums outline-hidden transition-colors",
                                  PHASE_BLOCK_STYLES[phase] ||
                                    PHASE_BLOCK_STYLES.UPCOMING
                                )}
                              >
                                <span className="truncate">
                                  {formatTimeRangeVi(b.startTime, b.endTime)}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
