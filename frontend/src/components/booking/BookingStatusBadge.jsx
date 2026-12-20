import { classifyBookingPhase } from "../../utils/bookingTime";
import { cn } from "../../utils/cn";

const PHASE_STYLES = {
  UPCOMING: {
    pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dot: "bg-emerald-600",
    label: "Đã xác nhận",
  },
  ONGOING: {
    pill: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-orange-300",
    dot: "bg-amber-600",
    label: "Đang diễn ra",
  },
  PAST: {
    pill: "bg-zinc-100 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-300",
    dot: "bg-zinc-500",
    label: "Đã hoàn tất",
  },
  CANCELLED: {
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
    dot: "bg-rose-600",
    label: "Đã hủy",
  },
};

export default function BookingStatusBadge({ booking, className = "" }) {
  const phase = classifyBookingPhase(booking);
  const style = PHASE_STYLES[phase] || PHASE_STYLES.UPCOMING;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style.pill,
        className
      )}
    >
      <span
        className={cn("size-1.5 shrink-0 rounded-full", style.dot)}
        aria-hidden
      />
      <span>{style.label}</span>
    </span>
  );
}
