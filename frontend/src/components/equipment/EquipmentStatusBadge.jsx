import { cn } from "../../utils/cn";

export default function EquipmentStatusBadge({ status, className = "" }) {
  const isAvailable = status === "AVAILABLE";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        isAvailable
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-300",
        className
      )}
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          isAvailable ? "bg-emerald-600" : "bg-zinc-500"
        )}
        aria-hidden
      />
      <span>{isAvailable ? "Sẵn sàng" : "Ngừng nhận đặt"}</span>
    </span>
  );
}
