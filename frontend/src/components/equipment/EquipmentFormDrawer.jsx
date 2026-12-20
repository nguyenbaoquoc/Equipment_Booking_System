import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  createEquipmentApi,
  updateEquipmentApi,
} from "../../services/equipmentService";
import Banner from "../common/Banner";
import Button from "../common/Button";
import {
  DESCRIPTION_MAX,
  EQUIPMENT_CODE_MAX,
  EQUIPMENT_CODE_MIN,
  EQUIPMENT_NAME_MAX,
  EQUIPMENT_NAME_MIN,
  LOCATION_MAX,
} from "../../utils/bookingTime";
import { cn } from "../../utils/cn";

export default function EquipmentFormDrawer({
  open,
  equipment = null,
  existingLocations = [],
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(equipment?.id);
  const firstInputRef = useRef(null);

  const [equipmentCode, setEquipmentCode] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    setEquipmentCode(equipment?.equipmentCode || "");
    setName(equipment?.name || "");
    setLocation(equipment?.location || "");
    setDescription(equipment?.description || "");
    setFieldErrors({});
    setServerError("");

    const timer = window.setTimeout(() => {
      firstInputRef.current?.focus();
    }, 120);

    return () => window.clearTimeout(timer);
  }, [open, equipment]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  const isDirty = isEdit
    ? name !== (equipment?.name || "") ||
      location !== (equipment?.location || "") ||
      description !== (equipment?.description || "")
    : Boolean(
        equipmentCode.trim() ||
          name.trim() ||
          location.trim() ||
          description.trim()
      );

  const handleBackdropClick = () => {
    if (!submitting && !isDirty) {
      onClose();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setServerError("");

    const nextErrors = {};
    const cleanCode = equipmentCode.trim();
    const cleanName = name.trim();
    const cleanLocation = location.trim();
    const cleanDesc = description.trim();

    if (!isEdit) {
      if (!cleanCode) {
        nextErrors.equipmentCode = "Chưa nhập mã thiết bị.";
      } else if (
        cleanCode.length < EQUIPMENT_CODE_MIN ||
        cleanCode.length > EQUIPMENT_CODE_MAX
      ) {
        nextErrors.equipmentCode = `Mã thiết bị phải từ ${EQUIPMENT_CODE_MIN} đến ${EQUIPMENT_CODE_MAX} ký tự.`;
      }
    }

    if (!cleanName) {
      nextErrors.name = "Chưa nhập tên thiết bị.";
    } else if (
      cleanName.length < EQUIPMENT_NAME_MIN ||
      cleanName.length > EQUIPMENT_NAME_MAX
    ) {
      nextErrors.name = `Tên thiết bị phải từ ${EQUIPMENT_NAME_MIN} đến ${EQUIPMENT_NAME_MAX} ký tự.`;
    }

    if (!cleanLocation) {
      nextErrors.location = "Chưa nhập vị trí phòng Lab.";
    } else if (cleanLocation.length > LOCATION_MAX) {
      nextErrors.location = `Vị trí tối đa ${LOCATION_MAX} ký tự.`;
    }

    if (cleanDesc.length > DESCRIPTION_MAX) {
      nextErrors.description = `Mô tả thông số tối đa ${DESCRIPTION_MAX} ký tự.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const saved = await updateEquipmentApi(equipment.id, {
          name: cleanName,
          location: cleanLocation,
          description: cleanDesc,
        });
        if (onSaved) onSaved(saved, "edit");
      } else {
        const saved = await createEquipmentApi({
          equipmentCode: cleanCode,
          name: cleanName,
          location: cleanLocation,
          description: cleanDesc,
        });
        if (onSaved) onSaved(saved, "create");
      }
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          "Không thể lưu thông tin thiết bị. Vui lòng kiểm tra lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const descOverLimit = description.trim().length > DESCRIPTION_MAX;
  const descNearLimit =
    description.length >= Math.floor(DESCRIPTION_MAX * 0.8);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex justify-end",
        open ? "pointer-events-auto" : "pointer-events-none"
      )}
      aria-hidden={!open}
    >
      <div
        onClick={handleBackdropClick}
        className={cn(
          "fixed inset-0 bg-black/15 transition-opacity ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          open ? "duration-500 opacity-100" : "duration-350 opacity-0"
        )}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-drawer-title"
        inert={!open ? "" : undefined}
        className={cn(
          "relative z-10 flex h-full w-full flex-col border-l border-border bg-surface shadow-modal sm:w-[28rem]",
          "transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          open ? "duration-500 translate-x-0" : "duration-350 translate-x-full"
        )}
      >
        {/* Header cố định */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <h2
              id="equipment-drawer-title"
              className="text-lg font-semibold text-foreground"
            >
              {isEdit ? "Chỉnh sửa thiết bị" : "Thêm thiết bị mới"}
            </h2>
            <p className="mt-1 text-sm text-muted text-pretty">
              {isEdit
                ? "Cập nhật tên, vị trí đặt máy và mô tả thông số kỹ thuật."
                : "Thiết bị mới tạo mặc định ở trạng thái Sẵn sàng nhận đặt."}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng ngăn nhập thiết bị"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* Thân cuộn */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form
            id="equipment-form"
            onSubmit={handleSubmit}
            noValidate
            className="space-y-5"
          >
            {serverError && <Banner tone="error" description={serverError} />}

            {/* Mã thiết bị */}
            <div className="space-y-1.5">
              <label
                htmlFor="eq-form-code"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Mã thiết bị <span className="text-red-600">*</span>
              </label>
              <input
                ref={isEdit ? undefined : firstInputRef}
                id="eq-form-code"
                type="text"
                disabled={isEdit}
                value={equipmentCode}
                onChange={(e) => {
                  setEquipmentCode(e.target.value);
                  if (fieldErrors.equipmentCode) {
                    setFieldErrors((prev) => ({ ...prev, equipmentCode: "" }));
                  }
                }}
                placeholder="Ví dụ: EQ-OSC-01"
                className={cn(
                  "h-11 w-full rounded-xl border px-3.5 font-mono text-base outline-hidden transition-colors placeholder:font-sans placeholder:text-muted md:h-10 md:text-sm",
                  isEdit
                    ? "cursor-not-allowed border-border bg-background text-muted"
                    : fieldErrors.equipmentCode
                    ? "border-red-500 bg-surface text-foreground focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong bg-surface text-foreground focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {isEdit ? (
                <p className="text-xs text-muted">
                  Mã thiết bị cố định sau khi tạo để giữ toàn vẹn lịch sử đặt.
                </p>
              ) : fieldErrors.equipmentCode ? (
                <p className="text-xs text-red-600">
                  {fieldErrors.equipmentCode}
                </p>
              ) : (
                <p className="text-xs text-muted">
                  Từ {EQUIPMENT_CODE_MIN} đến {EQUIPMENT_CODE_MAX} ký tự, không
                  trùng với máy khác.
                </p>
              )}
            </div>

            {/* Tên thiết bị */}
            <div className="space-y-1.5">
              <label
                htmlFor="eq-form-name"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Tên thiết bị <span className="text-red-600">*</span>
              </label>
              <input
                ref={isEdit ? firstInputRef : undefined}
                id="eq-form-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: "" }));
                  }
                }}
                placeholder="Ví dụ: Máy hiện sóng số Tektronix 200MHz"
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-3.5 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:h-10 md:text-sm",
                  fieldErrors.name
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {fieldErrors.name && (
                <p className="text-xs text-red-600">{fieldErrors.name}</p>
              )}
            </div>

            {/* Vị trí phòng Lab */}
            <div className="space-y-1.5">
              <label
                htmlFor="eq-form-location"
                className="block w-fit cursor-pointer text-sm font-medium text-foreground"
              >
                Vị trí phòng Lab <span className="text-red-600">*</span>
              </label>
              <input
                id="eq-form-location"
                type="text"
                list="lab-locations-list"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (fieldErrors.location) {
                    setFieldErrors((prev) => ({ ...prev, location: "" }));
                  }
                }}
                placeholder="Ví dụ: Phòng Lab Điện tử B1-203"
                className={cn(
                  "h-11 w-full rounded-xl border bg-surface px-3.5 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:h-10 md:text-sm",
                  fieldErrors.location
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {existingLocations.length > 0 && (
                <datalist id="lab-locations-list">
                  {existingLocations.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              )}
              {fieldErrors.location && (
                <p className="text-xs text-red-600">{fieldErrors.location}</p>
              )}
            </div>

            {/* Mô tả thông số */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="eq-form-desc"
                  className="w-fit cursor-pointer text-sm font-medium text-foreground"
                >
                  Mô tả thông số kỹ thuật{" "}
                  <span className="font-normal text-muted">(tùy chọn)</span>
                </label>

                {(descNearLimit || descOverLimit) && (
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      descOverLimit
                        ? "font-medium text-red-600"
                        : "text-muted"
                    )}
                  >
                    {description.length}/{DESCRIPTION_MAX}
                  </span>
                )}
              </div>
              <textarea
                id="eq-form-desc"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((prev) => ({ ...prev, description: "" }));
                  }
                }}
                placeholder="Thông số kỹ thuật, hướng dẫn lưu ý khi vận hành..."
                className={cn(
                  "w-full rounded-xl border bg-surface p-3 text-base text-foreground outline-hidden transition-colors placeholder:text-muted md:text-sm",
                  fieldErrors.description || descOverLimit
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/10"
                    : "border-border-strong focus:border-focus focus:ring-2 focus:ring-focus"
                )}
              />
              {fieldErrors.description && (
                <p className="text-xs text-red-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Footer cố định */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 md:min-h-10"
          >
            Hủy
          </Button>
          <Button
            type="submit"
            form="equipment-form"
            variant="primary"
            isLoading={submitting}
            className="min-h-11 md:min-h-10"
          >
            {isEdit ? "Lưu thay đổi" : "Thêm thiết bị"}
          </Button>
        </div>
      </aside>
    </div>
  );
}
