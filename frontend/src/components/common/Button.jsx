import { LoaderCircle } from "lucide-react";
import { cn } from "../../utils/cn";

function getVariantClasses(variant) {
  if (variant === "primary") {
    return "bg-primary text-primary-foreground hover:bg-primary-hover";
  }
  if (variant === "secondary") {
    return "bg-secondary text-foreground hover:bg-secondary-hover";
  }
  if (variant === "ghost") {
    return "bg-transparent text-muted hover:bg-foreground/5 hover:text-foreground";
  }
  if (variant === "danger") {
    return "bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 hover:text-rose-700 dark:text-rose-400";
  }
  return "border border-border-strong bg-surface text-foreground hover:bg-button-hover";
}

export default function Button({
  variant = "outline",
  icon: Icon,
  isLoading = false,
  disabled = false,
  type = "button",
  className = "",
  onClick,
  children,
  ...rest
}) {
  const handleClick = (event) => {
    if (isLoading || disabled) {
      event.preventDefault();
      return;
    }
    if (onClick) {
      onClick(event);
    }
  };

  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={isLoading || disabled || undefined}
      aria-busy={isLoading || undefined}
      onClick={handleClick}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-xl",
        "min-h-10 px-4 py-2 text-sm font-medium transition-colors",
        "max-w-full text-center leading-tight [overflow-wrap:anywhere]",
        "outline-hidden",
        isLoading && "cursor-progress",
        "disabled:cursor-not-allowed disabled:not-aria-busy:opacity-50",
        getVariantClasses(variant),
        className
      )}
      {...rest}
    >
      {Icon ? (
        isLoading ? (
          <LoaderCircle
            className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        ) : (
          <Icon className="size-4 shrink-0" aria-hidden />
        )
      ) : null}

      <span className={cn(!Icon && isLoading && "invisible")}>{children}</span>

      {!Icon && isLoading && (
        <LoaderCircle
          className="absolute inset-0 m-auto size-4 animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      )}
    </button>
  );
}
