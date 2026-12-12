import { Link } from "react-router-dom";
import { Layers } from "lucide-react";

export default function StagePlaceholderPage({
  stageLabel,
  heading,
  description,
}) {
  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border-strong bg-surface p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary"
          aria-hidden
        >
          <Layers className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-md bg-background px-2 py-0.5 text-xs font-medium text-muted">
            {stageLabel}
          </span>
          <h2 className="mt-2 text-lg font-semibold text-foreground">
            {heading}
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted text-pretty">
            {description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              to="/profile"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground outline-hidden transition-colors hover:bg-button-hover"
            >
              Kiểm tra Hồ sơ & Mật khẩu (Chặng 3)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
