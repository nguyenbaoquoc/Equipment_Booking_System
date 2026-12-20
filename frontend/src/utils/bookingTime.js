// Hằng số nghiệp vụ khớp với BookingRuleProperties & ValidationConstants của Backend Spring Boot
export const MAX_DURATION_HOURS = 4;
export const MAX_DURATION_MINUTES = MAX_DURATION_HOURS * 60;
export const MAX_ADVANCE_DAYS = 14;
export const PURPOSE_MAX_LENGTH = 200;
export const CANCEL_REASON_MAX_LENGTH = 500;
export const EQUIPMENT_CODE_MIN = 2;
export const EQUIPMENT_CODE_MAX = 100;
export const EQUIPMENT_NAME_MIN = 3;
export const EQUIPMENT_NAME_MAX = 255;
export const LOCATION_MAX = 255;
export const DESCRIPTION_MAX = 1000;

// Khung giờ hiển thị trên lưới trục thời gian trong ngày (07:00 -> 21:00)
export const TIMELINE_START_HOUR = 7;
export const TIMELINE_END_HOUR = 21;

const WEEKDAY_SHORT_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAY_FULL_VI = [
  "Chủ Nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];

function pad2(num) {
  return String(num).padStart(2, "0");
}

// Trả về chuỗi "YYYY-MM-DD" theo giờ máy local (không lệch múi giờ UTC)
export function toLocalDateKey(date) {
  const d = date instanceof Date ? date : parseLocalDateTime(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

// Trả về chuỗi "HH:mm" theo giờ máy local
export function toLocalTimeKey(date) {
  const d = date instanceof Date ? date : parseLocalDateTime(date);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// Ghép "YYYY-MM-DD" và "HH:mm" thành "YYYY-MM-DDTHH:mm:00" gửi lên LocalDateTime của Spring Boot
export function toLocalIsoDateTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return "";
  const cleanTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return `${dateStr}T${cleanTime}`;
}

// Chuyển chuỗi LocalDateTime từ Backend ("2026-12-04T09:00:00") thành đối tượng Date local chính xác
export function parseLocalDateTime(value) {
  if (!value) return new Date(NaN);
  if (value instanceof Date) return new Date(value.getTime());

  const [datePart, timePart = "00:00:00"] = String(value).split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = 0, minute = 0, second = 0] = timePart
    .replace(/Z$/, "")
    .split(":")
    .map((part) => Number(part.split(".")[0]));

  return new Date(year, (month || 1) - 1, day || 1, hour, minute, second);
}

export function addDays(baseDate, days) {
  const next = new Date(baseDate.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfLocalDay(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatDateVi(value) {
  const d = parseLocalDateTime(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDateTimeVi(value) {
  const d = parseLocalDateTime(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())} · ${pad2(
    d.getDate()
  )}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function classifyBookingPhase(booking, now = new Date()) {
  if (!booking) return "PAST";
  if (booking.status === "CANCELLED") return "CANCELLED";

  const start = parseLocalDateTime(booking.startTime);
  const end = parseLocalDateTime(booking.endTime);

  if (!Number.isNaN(start.getTime()) && start > now) {
    return "UPCOMING";
  }
  if (!Number.isNaN(end.getTime()) && end > now) {
    return "ONGOING";
  }
  return "PAST";
}

export function canCancelBooking(booking, now = new Date()) {
  if (!booking || booking.status !== "CONFIRMED") return false;
  const start = parseLocalDateTime(booking.startTime);
  return !Number.isNaN(start.getTime()) && start > now;
}

export function formatShortDayMonthVi(value) {
  const d = parseLocalDateTime(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

export function formatWeekdayShortVi(value) {
  const d = parseLocalDateTime(value);
  if (Number.isNaN(d.getTime())) return "";
  return WEEKDAY_SHORT_VI[d.getDay()];
}

export function formatWeekdayFullVi(value) {
  const d = parseLocalDateTime(value);
  if (Number.isNaN(d.getTime())) return "";
  return WEEKDAY_FULL_VI[d.getDay()];
}

export function formatTimeRangeVi(startIso, endIso) {
  const start = parseLocalDateTime(startIso);
  const end = parseLocalDateTime(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  return `${toLocalTimeKey(start)} – ${toLocalTimeKey(end)}`;
}

export function formatDurationVi(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "0 phút";
  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
  if (hours > 0) return `${hours} giờ`;
  return `${mins} phút`;
}

export function formatRelativeUntilVi(targetIso, now = new Date()) {
  const target = parseLocalDateTime(targetIso);
  const diffMs = target.getTime() - now.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) return "Đang diễn ra";

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) {
    return `Sau ${totalMinutes} phút`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remMins = totalMinutes % 60;
  if (totalHours < 24) {
    return remMins > 0
      ? `Sau ${totalHours}g ${remMins}p`
      : `Sau ${totalHours} giờ`;
  }
  const days = Math.floor(totalHours / 24);
  return `Sau ${days} ngày`;
}

// Sinh dải 15 mốc ngày (Hôm nay -> +14 ngày) phục vụ thanh chọn ngày nhanh
export function buildBookableDays(now = new Date()) {
  const todayStart = startOfLocalDay(now);
  const days = [];
  for (let i = 0; i <= MAX_ADVANCE_DAYS; i += 1) {
    const d = addDays(todayStart, i);
    days.push({
      dateKey: toLocalDateKey(d),
      date: d,
      weekdayShort: i === 0 ? "H.nay" : WEEKDAY_SHORT_VI[d.getDay()],
      weekdayFull: WEEKDAY_FULL_VI[d.getDay()],
      dayNumber: pad2(d.getDate()),
      monthNumber: pad2(d.getMonth() + 1),
      isToday: i === 0,
    });
  }
  return days;
}

// Tính giờ bắt đầu mặc định hợp lý (làm tròn lên mốc 30 phút tiếp theo trong tương lai)
export function getDefaultBookingDraft(now = new Date()) {
  const rounded = new Date(now.getTime());
  rounded.setSeconds(0, 0);
  const mins = rounded.getMinutes();
  const addMins = mins < 30 ? 30 - mins : 60 - mins;
  rounded.setMinutes(mins + addMins);

  // Nếu đã quá 21:00 tối -> gợi ý sáng ngày mai lúc 08:00
  if (rounded.getHours() >= 21) {
    const tomorrow = addDays(startOfLocalDay(now), 1);
    tomorrow.setHours(8, 0, 0, 0);
    return {
      dateStr: toLocalDateKey(tomorrow),
      startTimeStr: "08:00",
      endTimeStr: "10:00",
    };
  }

  // Nếu trước 07:00 sáng -> gợi ý 08:00 hôm nay
  if (rounded.getHours() < 7) {
    rounded.setHours(8, 0, 0, 0);
  }

  const end = new Date(rounded.getTime() + 2 * 60 * 60 * 1000);
  // Không để mặc định vượt qua nửa đêm sang ngày hôm sau trên cùng 1 ô ngày
  if (toLocalDateKey(end) !== toLocalDateKey(rounded)) {
    end.setHours(23, 30, 0, 0);
  }

  return {
    dateStr: toLocalDateKey(rounded),
    startTimeStr: toLocalTimeKey(rounded),
    endTimeStr: toLocalTimeKey(end),
  };
}

// Cộng thêm N giờ từ giờ bắt đầu (giới hạn trong ngày 23:59)
export function addHoursToTimeStr(startTimeStr, hoursToAdd) {
  if (!startTimeStr || !startTimeStr.includes(":")) return "";
  const [h, m] = startTimeStr.split(":").map(Number);
  const totalMinutes = h * 60 + m + hoursToAdd * 60;
  const clamped = Math.min(totalMinutes, 23 * 60 + 59);
  const endH = Math.floor(clamped / 60);
  const endM = clamped % 60;
  return `${pad2(endH)}:${pad2(endM)}`;
}

// Lọc các busySlots giao cắt với một ngày cụ thể "YYYY-MM-DD"
export function getBusySlotsForDate(dateStr, busySlots = []) {
  if (!dateStr) return [];
  const dayStart = parseLocalDateTime(`${dateStr}T00:00:00`);
  const dayEnd = parseLocalDateTime(`${dateStr}T23:59:59`);

  return busySlots
    .filter((slot) => {
      const s = parseLocalDateTime(slot.startTime);
      const e = parseLocalDateTime(slot.endTime);
      return s < dayEnd && dayStart < e;
    })
    .sort(
      (a, b) =>
        parseLocalDateTime(a.startTime).getTime() -
        parseLocalDateTime(b.startTime).getTime()
    );
}

// Gợi ý tối đa 4 khe giờ trống (mỗi khe 2 giờ hoặc phần trống còn lại >= 1 giờ) trong khung 07:00 - 21:00
export function getSuggestedFreeSlotsForDate(
  dateStr,
  busySlots = [],
  now = new Date()
) {
  if (!dateStr) return [];
  const dayOpen = parseLocalDateTime(
    `${dateStr}T${pad2(TIMELINE_START_HOUR)}:00:00`
  );
  const dayClose = parseLocalDateTime(
    `${dateStr}T${pad2(TIMELINE_END_HOUR)}:00:00`
  );

  // Nếu là hôm nay, điểm bắt đầu tìm trống không được nằm trong quá khứ
  let cursor = new Date(dayOpen.getTime());
  if (toLocalDateKey(now) === dateStr && now > cursor) {
    const roundedNow = new Date(now.getTime());
    roundedNow.setSeconds(0, 0);
    const mins = roundedNow.getMinutes();
    roundedNow.setMinutes(mins + (mins < 30 ? 30 - mins : 60 - mins));
    if (roundedNow > cursor) {
      cursor = roundedNow;
    }
  }

  if (cursor >= dayClose) return [];

  const dayBusy = getBusySlotsForDate(dateStr, busySlots);
  const freeWindows = [];

  for (const slot of dayBusy) {
    const busyStart = parseLocalDateTime(slot.startTime);
    const busyEnd = parseLocalDateTime(slot.endTime);

    if (busyStart > cursor) {
      const gapEnd = busyStart < dayClose ? busyStart : dayClose;
      const gapMins = (gapEnd.getTime() - cursor.getTime()) / 60000;
      if (gapMins >= 60) {
        const suggestedEnd = new Date(
          Math.min(gapEnd.getTime(), cursor.getTime() + 120 * 60000)
        );
        freeWindows.push({
          startTimeStr: toLocalTimeKey(cursor),
          endTimeStr: toLocalTimeKey(suggestedEnd),
          freeUntilStr: toLocalTimeKey(gapEnd),
        });
      }
    }

    if (busyEnd > cursor) {
      cursor = new Date(busyEnd.getTime());
    }
    if (cursor >= dayClose) break;
  }

  if (cursor < dayClose) {
    const gapMins = (dayClose.getTime() - cursor.getTime()) / 60000;
    if (gapMins >= 60) {
      const suggestedEnd = new Date(
        Math.min(dayClose.getTime(), cursor.getTime() + 120 * 60000)
      );
      freeWindows.push({
        startTimeStr: toLocalTimeKey(cursor),
        endTimeStr: toLocalTimeKey(suggestedEnd),
        freeUntilStr: toLocalTimeKey(dayClose),
      });
    }
  }

  return freeWindows.slice(0, 4);
}

// Kiểm tra hợp lệ khung giờ đặt lịch khớp chính xác hàm validateTime() và existsOverlappingBooking() của Backend
export function validateBookingWindow({
  dateStr,
  startTimeStr,
  endTimeStr,
  busySlots = [],
  now = new Date(),
}) {
  if (!dateStr || !startTimeStr || !endTimeStr) {
    return {
      valid: false,
      durationMinutes: 0,
      error: "Vui lòng chọn đầy đủ ngày, giờ bắt đầu và giờ kết thúc.",
    };
  }

  const start = parseLocalDateTime(toLocalIsoDateTime(dateStr, startTimeStr));
  const end = parseLocalDateTime(toLocalIsoDateTime(dateStr, endTimeStr));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      valid: false,
      durationMinutes: 0,
      error: "Định dạng ngày giờ không hợp lệ.",
    };
  }

  const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);

  if (durationMinutes <= 0) {
    return {
      valid: false,
      durationMinutes,
      error: "Giờ kết thúc phải lớn hơn giờ bắt đầu.",
    };
  }

  if (start.getTime() <= now.getTime()) {
    return {
      valid: false,
      durationMinutes,
      error: "Thời gian bắt đầu phải nằm trong tương lai.",
    };
  }

  if (durationMinutes > MAX_DURATION_MINUTES) {
    return {
      valid: false,
      durationMinutes,
      error: `Thời lượng đang chọn là ${formatDurationVi(
        durationMinutes
      )} — vượt mức tối đa ${MAX_DURATION_HOURS} giờ mỗi lượt.`,
    };
  }

  const latestAllowedStart = new Date(
    now.getTime() + MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000
  );
  if (start.getTime() > latestAllowedStart.getTime()) {
    return {
      valid: false,
      durationMinutes,
      error: `Chỉ được đặt trước tối đa ${MAX_ADVANCE_DAYS} ngày tính từ thời điểm hiện tại.`,
    };
  }

  // Kiểm tra giao cắt: startA < endB AND startB < endA
  const conflictingSlot = busySlots.find((slot) => {
    const slotStart = parseLocalDateTime(slot.startTime);
    const slotEnd = parseLocalDateTime(slot.endTime);
    return start < slotEnd && slotStart < end;
  });

  if (conflictingSlot) {
    const rangeLabel = formatTimeRangeVi(
      conflictingSlot.startTime,
      conflictingSlot.endTime
    );
    return {
      valid: false,
      durationMinutes,
      conflictingSlot,
      error: conflictingSlot.mine
        ? `Trùng với ca bạn đã đặt (${rangeLabel}).`
        : `Trùng với khung giờ đã có người đặt (${rangeLabel}).`,
    };
  }

  return {
    valid: true,
    durationMinutes,
    error: "",
  };
}
