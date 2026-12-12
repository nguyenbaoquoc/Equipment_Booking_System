import { CircleAlert, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "../../utils/cn";

const TONE_MAP = {
  info: {
    box: "border-border-strong bg-background",
    icon: Info,
    iconColor: "text-muted",
    titleColor: "text-foreground",
    role: "status",
  },
  warning: {
    box: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10",
    icon: TriangleAlert,
    iconColor: "text-amber-700 dark:text-orange-400",
    titleColor: "text-amber-800 dark:text-orange-300",
    role: "status",
  },
  error: {
    box: "border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10",
    icon: CircleAlert,
    iconColor: "text-red-600 dark:text-red-400",
    titleColor: "text-red-700 dark:text-red-300",
    role: "alert",
  },
};

export default function Banner({
  tone = "info",
  title,
  description,
  action,
  onDismiss,
  className = "",
}) {
  const config = TONE_MAP[tone] || TONE_MAP.info;
  const Icon = config.icon;
  const canDismiss = tone !== "error" && Boolean(onDismiss);

  return (
    <div
      role={config.role}
      className={cn(
        "flex gap-3 rounded-2xl border p-4",
        config.box,
        className
      )}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", config.iconColor)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && (
          <p className={cn("text-sm font-medium", config.titleColor)}>{title}</p>
        )}
        {description && (
          <p
            className={cn(
              "text-sm text-pretty text-foreground/80",
              title && "mt-0.5"
            )}
          >
            {description}
          </p>
        )}
      </div>

      {(action || canDismiss) && (
        <div className="flex shrink-0 items-center gap-1 self-center">
          {action}
          {canDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Đóng thông báo"
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
