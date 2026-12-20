import { useEffect, useMemo, useRef, useState } from "react";
import { FileX2, RefreshCw, Search, X } from "lucide-react";
import {
  getAllCancellationsApi,
  getBookingByIdApi,
} from "../services/bookingService";
import BookingDetailModal from "../components/booking/BookingDetailModal";
import Avatar from "../components/common/Avatar";
import Banner from "../components/common/Banner";
import Button from "../components/common/Button";
import Pagination from "../components/common/Pagination";
import { formatDateTimeVi, parseLocalDateTime } from "../utils/bookingTime";

export default function ManageCancellationsPage() {
  const searchInputRef = useRef(null);

  const [cancellations, setCancellations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal xem chi tiết ca đặt tương ứng
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailBooking, setDetailBooking] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchCancellations = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllCancellationsApi();
      setCancellations(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể tải nhật ký hủy lịch toàn hệ thống."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCancellations();
  }, []);

  const filteredCancellations = useMemo(() => {
    const cleanQuery = keyword.trim().toLocaleLowerCase("vi");

    return [...cancellations]
      .filter((item) => {
        if (!cleanQuery) return true;
        const hay = `#${item.bookingId} ${item.cancelledByFullName || ""} ${
          item.cancelledByUsername || ""
        } ${item.reason || ""}`.toLocaleLowerCase("vi");
        return hay.includes(cleanQuery);
      })
      .sort(
        (a, b) =>
          parseLocalDateTime(b.cancelledAt).getTime() -
          parseLocalDateTime(a.cancelledAt).getTime()
      );
  }, [cancellations, keyword]);

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, pageSize]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCancellations.slice(start, start + pageSize);
  }, [filteredCancellations, currentPage, pageSize]);

  const handleOpenBookingDetail = async (bookingId) => {
    setDetailOpen(true);
    setDetailBooking(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const data = await getBookingByIdApi(bookingId);
      setDetailBooking(data);
    } catch (err) {
      setDetailError(
        err.response?.data?.message ||
          "Không thể tải thông tin chi tiết của ca đặt này."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const hasKeyword = keyword.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Thanh công cụ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Tổng cộng{" "}
          <span className="font-medium tabular-nums text-foreground">
            {filteredCancellations.length}
          </span>{" "}
          lượt hủy được ghi nhận
        </p>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-initial">
            <Search
              className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-4 text-muted"
              aria-hidden
            />
            <input
              ref={searchInputRef}
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã ca, người hủy, lý do..."
              aria-label="Tìm kiếm trong nhật ký hủy lịch"
              className="h-10 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-10 text-base text-foreground outline-hidden transition-colors placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:text-sm [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
            />
            {keyword && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => {
                  setKeyword("");
                  searchInputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-1 my-auto flex size-8 items-center justify-center rounded-lg text-muted outline-hidden hover:bg-foreground/5 hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <Button
            variant="outline"
            icon={RefreshCw}
            isLoading={loading}
            onClick={fetchCancellations}
            className="h-10 shrink-0"
          >
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        </div>
      </div>

      {error && (
        <Banner
          tone="error"
          title="Không tải được nhật ký hủy lịch"
          description={error}
          action={
            <Button
              variant="outline"
              onClick={fetchCancellations}
              className="min-h-9 h-9 px-3 text-xs"
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* Bảng nhật ký hủy */}
      <div className="@container overflow-hidden rounded-2xl border border-border-strong bg-surface">
        {loading ? (
          <div className="divide-y divide-border p-5 space-y-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 pt-4 first:pt-0"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-44 rounded bg-foreground/10" />
                  <div className="h-3.5 w-80 max-w-full rounded bg-foreground/6" />
                </div>
                <div className="h-8 w-24 rounded-lg bg-foreground/8" />
              </div>
            ))}
          </div>
        ) : filteredCancellations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-background text-muted"
              aria-hidden
            >
              <FileX2 className="size-6" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {hasKeyword
                ? "Không tìm thấy bản ghi hủy phù hợp"
                : "Chưa có lượt hủy lịch nào trên hệ thống"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted text-pretty">
              {hasKeyword
                ? "Thử thay đổi từ khóa tìm kiếm hoặc xóa từ khóa hiện tại."
                : "Mọi thao tác hủy ca đặt của thành viên và quản lý sẽ được lưu vết minh bạch tại đây."}
            </p>
            {hasKeyword && (
              <Button
                variant="outline"
                onClick={() => setKeyword("")}
                className="mt-5"
              >
                Xóa tìm kiếm
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted">
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Mã ca đặt
                    </th>
                    <th className="w-px whitespace-nowrap px-4 py-3">
                      Thời điểm hủy
                    </th>
                    <th className="px-4 py-3">Người thực hiện hủy</th>
                    <th className="px-4 py-3">Lý do hủy</th>
                    <th className="w-px whitespace-nowrap px-4 py-3 text-right">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {paginatedItems.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-surface-hover"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenBookingDetail(item.bookingId)
                          }
                          className="font-mono text-xs font-semibold text-primary outline-hidden hover:underline"
                        >
                          #{item.bookingId}
                        </button>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 align-top tabular-nums text-foreground">
                        {formatDateTimeVi(item.cancelledAt)}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            seed={
                              item.cancelledByUserId ||
                              item.cancelledByUsername
                            }
                            name={item.cancelledByFullName}
                            username={item.cancelledByUsername}
                            className="size-8 text-xs"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {item.cancelledByFullName ||
                                item.cancelledByUsername}
                            </p>
                            {item.cancelledByUsername && (
                              <p className="truncate font-mono text-xs text-muted">
                                @{item.cancelledByUsername}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-md px-4 py-3.5 align-top">
                        <p
                          className="line-clamp-2 text-sm text-foreground/85 text-pretty"
                          title={item.reason}
                        >
                          {item.reason || "—"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                        <Button
                          variant="outline"
                          onClick={() =>
                            handleOpenBookingDetail(item.bookingId)
                          }
                          className="min-h-8 h-8 rounded-lg px-2.5 text-xs"
                        >
                          Xem ca đặt
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Dưới sm (Mobile 375px) */}
            <div className="divide-y divide-border sm:hidden">
              {paginatedItems.map((item) => (
                <div key={item.id} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenBookingDetail(item.bookingId)}
                      className="font-mono text-sm font-semibold text-primary outline-hidden hover:underline"
                    >
                      Ca #{item.bookingId}
                    </button>
                    <span className="text-xs tabular-nums text-muted">
                      {formatDateTimeVi(item.cancelledAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Avatar
                      seed={item.cancelledByUserId || item.cancelledByUsername}
                      name={item.cancelledByFullName}
                      username={item.cancelledByUsername}
                      className="size-7 text-xs"
                    />
                    <span className="min-w-0 truncate text-xs font-medium text-foreground">
                      {item.cancelledByFullName || item.cancelledByUsername}
                    </span>
                    {item.cancelledByUsername && (
                      <span className="font-mono text-xs text-muted">
                        @{item.cancelledByUsername}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-foreground/85 text-pretty">
                    {item.reason || "—"}
                  </p>

                  <div className="flex justify-end pt-1">
                    <Button
                      variant="outline"
                      onClick={() => handleOpenBookingDetail(item.bookingId)}
                      className="min-h-8 h-8 rounded-lg px-3 text-xs"
                    >
                      Xem chi tiết ca đặt
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              totalItems={filteredCancellations.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="lượt hủy"
            />
          </>
        )}
      </div>

      <BookingDetailModal
        open={detailOpen}
        booking={detailBooking}
        loading={detailLoading}
        error={detailError}
        onClose={() => setDetailOpen(false)}
      />
    </div>
  );
}
