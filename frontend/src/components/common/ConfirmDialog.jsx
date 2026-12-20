import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Trash2 } from "lucide-react";
import Banner from "./Banner";
import Button from "./Button";
import { cn } from "../../utils/cn";

export default function ConfirmDialog({
  open,
  tone = "danger",
  title,
  description,
  targetName,
  confirmLabel,
  cancelLabel = "Hủy",
  loading = false,
  error = "",
  onConfirm,
  onClose,
}) {
  const cancelBtnRef = useRef(null);
  const isDanger = tone === "danger";

  useEffect(() => {
    if (!open) return undefined;

    const frame = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => {
          if (!loading) onClose();
        }}
        className="fixed inset-0 bg-black/30"
        aria-hidden
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-modal"
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full",
              isDanger
                ? "bg-rose-500/10 text-rose-700"
                : "bg-background text-foreground"
            )}
          >
            {isDanger ? (
              <Trash2 className="size-5" aria-hidden />
            ) : (
              <AlertCircle className="size-5" aria-hidden />
            )}
          </div>

          <h2
            id="confirm-dialog-title"
            className="text-lg font-semibold text-foreground"
          >
            {title}
          </h2>

          <div className="col-span-2 mt-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:mt-0.5">
            <p
              id="confirm-dialog-desc"
              className="text-sm/6 text-muted text-pretty"
            >
              {targetName ? (
                <>
                  <span className="font-medium text-foreground break-words">
                    {targetName}
                  </span>{" "}
                </>
              ) : null}
              {description}
            </p>

            {error && <Banner tone="error" description={error} className="mt-3" />}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            ref={cancelBtnRef}
            variant="secondary"
            disabled={loading}
            onClick={onClose}
            className="min-h-11 md:min-h-10"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? "danger" : "primary"}
            isLoading={loading}
            onClick={onConfirm}
            className="min-h-11 md:min-h-10"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
