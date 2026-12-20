import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn";

function buildPageWindow(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis-end", totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [
      1,
      "ellipsis-start",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}

export default function Pagination({
  totalItems,
  currentPage,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
  itemLabel = "mục",
}) {
  if (!totalItems || totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const pageTokens = buildPageWindow(safePage, totalPages);

  const formatNum = (n) => n.toLocaleString("vi-VN");
  const showPageSizeSelect =
    Boolean(onPageSizeChange) && totalItems > pageSizeOptions[0];

  return (
    <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-3">
      <p className="text-sm tabular-nums text-muted">
        <span className="hidden sm:inline">
          {formatNum(start)} tới {formatNum(end)} trong{" "}
        </span>
        {formatNum(totalItems)} {itemLabel}
      </p>

      {(showPageSizeSelect || totalPages > 1) && (
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {showPageSizeSelect && (
            <label className="hidden sm:inline-flex items-center gap-2 text-xs text-muted">
              <span>Mỗi trang</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                aria-label="Số mục mỗi trang"
                className="h-9 rounded-lg border border-border-strong bg-surface px-2.5 text-sm font-medium tabular-nums text-foreground outline-hidden focus:border-focus focus:ring-2 focus:ring-focus"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          )}

          {totalPages > 1 && (
            <nav aria-label="Phân trang" className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Trang trước"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
                className="inline-flex size-9 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>

              {/* Màn hẹp dưới sm: chỉ hiện dạng 1 / 4 */}
              <span className="px-2 text-sm font-medium tabular-nums text-foreground sm:hidden">
                {safePage} / {totalPages}
              </span>

              {/* Từ sm trở lên: cửa sổ 7 ô cố định */}
              <div className="hidden sm:flex sm:items-center sm:gap-1">
                {pageTokens.map((token) => {
                  if (typeof token === "string") {
                    return (
                      <span
                        key={token}
                        aria-hidden
                        className="inline-flex size-9 items-center justify-center text-sm text-muted select-none"
                      >
                        …
                      </span>
                    );
                  }

                  const isCurrent = token === safePage;
                  return (
                    <button
                      key={token}
                      type="button"
                      aria-label={`Trang ${token}`}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => onPageChange(token)}
                      className={cn(
                        "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium tabular-nums outline-hidden transition-colors",
                        isCurrent
                          ? "border-transparent bg-secondary text-foreground"
                          : "border-transparent text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
                      )}
                    >
                      {token}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Trang sau"
                disabled={safePage >= totalPages}
                onClick={() => onPageChange(safePage + 1)}
                className="inline-flex size-9 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
