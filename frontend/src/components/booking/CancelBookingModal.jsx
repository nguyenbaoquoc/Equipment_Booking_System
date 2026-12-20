import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { cancelBookingApi } from "../../services/bookingService";
import Banner from "../common/Banner";
import Button from "../common/Button";
import {
  CANCEL_REASON_MAX_LENGTH,
  formatDateVi,
  formatTimeRangeVi,
} from "../../utils/bookingTime";
import { cn } from "../../utils/cn";

export default function CancelBookingModal({
  open,
  booking,
  onClose,
  onCancelled,
}) {
  const { user, isManager } = useAuth();
  const reasonInputRef = useRef(null);

  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isOwn = Boolean(
    booking && user && Number(booking.userId) === Number(user.id)
  );
  const requiresReason = Boolean(booking && !isOwn && isManager);

  useEffect(() => {
    if (!open) return undefined;

    setReason("");
    setFieldError("");
    setServerError("");

    const frame = window.requestAnimationFrame(() => {
      reasonInputRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, booking?.id, submitting, onClose]);

  if (!open || !booking) return null;

  const overLimit = reason.trim().length > CANCEL_REASON_MAX_LENGTH;
  const nearLimit = reason.length >= Math.floor(CANCEL_REASON_MAX_LENGTH * 0.8);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldError("");
    setServerError("");

    const cleanReason = reason.trim();
    if (requiresReason && !cleanReason) {
      setFieldError("Vui lòng nhập lý do hủy ca đặt của thành viên.");
      reasonInputRef.current?.focus();
      return;
    }

    if (cleanReason.length > CANCEL_REASON_MAX_LENGTH) {
      setFieldError(
        `Lý do hủy tối đa ${CANCEL_REASON_MAX_LENGTH} ký tự.`
      );
      reasonInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await cancelBookingApi(booking.id, {
        reason: cleanReason,
      });
      if (onCancelled) {
        onCancelled(response.result || booking);
      }
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          "Không thể hủy lượt đặt lịch lúc này. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Có ô nhập nên bấm ra ngoài không đóng (I20) */}
      <div className="fixed inset-0 bg-black/30" aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-booking-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2
              id="cancel-booking-title"
              className="text-lg font-semibold text-foreground"
            >
              Hủy lượt đặt lịch?
            </h2>
            <p className="mt-2 text-sm/6 text-muted text-pretty">
              Ca đặt{" "}
              <span className="font-mono font-medium text-foreground">
                #{booking.id}
              </span>{" "}
              cho thiết bị{" "}
              <span className="font-medium text-foreground">
                {booking.equipmentName}
              </span>{" "}
              ({formatDateVi(booking.startTime)} ·{" "}
              <span className="tabular-nums">
                {formatTimeRangeVi(booking.startTime, booking.endTime)}
              </span>
              ) sẽ được giải phóng ngay để người khác có thể đặt.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại hủy lịch"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {requiresReason && (
            <Banner
              tone="warning"
              title="Hủy thay mặt thành viên"
              description={`Bạn đang hủy ca của ${
                booking.userFullName || booking.username
              }. Lý do hủy là bắt buộc và sẽ được lưu vào nhật ký hệ thống.`}
            />
          )}

          {serverError && <Banner tone="error" description={serverError} />}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="cancel-booking-reason"
                className="w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Lý do hủy{" "}
                {requiresReason ? (
                  <span className="text-red-600">*</span>
                ) : (
                  <span className="font-normal text-muted">(tùy chọn)</span>
                )}
              </label>

              {(nearLimit || overLimit) && (
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    overLimit ? "font-medium text-red-600" : "text-muted"
                  )}
                >
                  {reason.length}/{CANCEL_REASON_MAX_LENGTH}
                </span>
              )}
            </div>

            <textarea
              ref={reasonInputRef}
              id="cancel-booking-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldError) setFieldError("");
              }}
              placeholder={
                requiresReason
                  ? "Ví dụ: Thiết bị cần hiệu chuẩn đột xuất trong khung giờ này"
                  : "Ví dụ: Đổi lịch thực hành sang tuần sau"
              }
              className={cn(
                "w-full rounded-xl border bg-surface p-3 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
                fieldError || overLimit
                  ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                  : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
              )}
            />

            {fieldError && (
              <p className="text-xs text-red-600">{fieldError}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={onClose}
              className="min-h-11 md:min-h-10"
            >
              Giữ lại lịch
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={submitting}
              className="min-h-11 md:min-h-10"
            >
              Xác nhận hủy lịch
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
