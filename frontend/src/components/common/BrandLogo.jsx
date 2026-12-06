import { Cpu } from "lucide-react";
import { cn } from "../../utils/cn";

export default function BrandLogo({
  size = "default",
  showText = true,
  textClassName = "",
  className = "",
}) {
  const iconBoxSize = size === "lg" ? "size-10 rounded-xl" : "size-8 rounded-lg";
  const iconSize = size === "lg" ? "size-5" : "size-4";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-primary text-primary-foreground",
          iconBoxSize
        )}
        aria-hidden
      >
        <Cpu className={iconSize} />
      </span>
      {showText && (
        <span
          className={cn(
            "font-semibold tracking-normal text-foreground whitespace-nowrap",
            size === "lg" ? "text-lg" : "text-sm",
            textClassName
          )}
        >
          LEBS Lab
        </span>
      )}
    </span>
  );
}
