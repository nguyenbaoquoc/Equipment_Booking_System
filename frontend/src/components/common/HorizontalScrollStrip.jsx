import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn";

export default function HorizontalScrollStrip({
  children,
  selectedKey,
  showSlider = true,
  showArrows = true,
  className = "",
  contentClassName = "flex items-center gap-1.5",
}) {
  const scrollerRef = useRef(null);
  const trackRef = useRef(null);
  const hasDraggedStripRef = useRef(false);
  const firstMountRef = useRef(true);

  const [metrics, setMetrics] = useState({
    canScrollLeft: false,
    canScrollRight: false,
    isOverflowing: false,
    thumbWidthPct: 100,
    thumbLeftPct: 0,
  });

  const [isDraggingStrip, setIsDraggingStrip] = useState(false);
  const [isDraggingThumb, setIsDraggingThumb] = useState(false);

  const updateMetrics = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const isOverflowing = scrollWidth > clientWidth + 2;
    const canScrollLeft = scrollLeft > 1;
    const canScrollRight = scrollLeft + clientWidth < scrollWidth - 1;

    const rawThumbPct = isOverflowing ? (clientWidth / scrollWidth) * 100 : 100;
    const thumbWidthPct = Math.min(100, Math.max(rawThumbPct, 18));
    const maxScroll = Math.max(scrollWidth - clientWidth, 1);
    const thumbLeftPct = isOverflowing
      ? (scrollLeft / maxScroll) * (100 - thumbWidthPct)
      : 0;

    setMetrics({
      canScrollLeft,
      canScrollRight,
      isOverflowing,
      thumbWidthPct,
      thumbLeftPct,
    });
  }, []);

  // Đo kích thước khi cuộn, khi mở Drawer hoặc đổi độ rộng khung
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    updateMetrics();
    const rafId = requestAnimationFrame(updateMetrics);

    el.addEventListener("scroll", updateMetrics, { passive: true });

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateMetrics);
      observer.observe(el);
      if (el.firstElementChild) {
        observer.observe(el.firstElementChild);
      }
    }

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", updateMetrics);
      if (observer) observer.disconnect();
    };
  }, [updateMetrics, children]);

  // Tự động đưa mục đang chọn ([data-selected="true"]) vào gọn trong khung nhìn, không bị cắt nửa ô
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !selectedKey) return;

    const selectedItem = el.querySelector('[data-selected="true"]');
    if (!selectedItem) return;

    const itemLeft = selectedItem.offsetLeft;
    const itemRight = itemLeft + selectedItem.offsetWidth;
    const viewLeft = el.scrollLeft + 32;
    const viewRight = el.scrollLeft + el.clientWidth - 32;

    if (itemLeft < viewLeft || itemRight > viewRight) {
      const targetScroll =
        itemLeft - el.clientWidth / 2 + selectedItem.offsetWidth / 2;
      el.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: firstMountRef.current ? "auto" : "smooth",
      });
    }
    firstMountRef.current = false;
  }, [selectedKey]);

  const scrollByPage = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth * 0.75,
      behavior: "smooth",
    });
  };

  // Kéo trực tiếp trên dải các ô ngày bằng chuột trái
  const handleStripMouseDown = (event) => {
    if (event.button !== 0) return;
    const el = scrollerRef.current;
    if (!el || !metrics.isOverflowing) return;

    const startX = event.clientX;
    const startScrollLeft = el.scrollLeft;
    hasDraggedStripRef.current = false;

    const handleMouseMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      if (Math.abs(dx) > 5) {
        hasDraggedStripRef.current = true;
        setIsDraggingStrip(true);
        el.scrollLeft = startScrollLeft - dx;
      }
    };

    const handleMouseUp = () => {
      setIsDraggingStrip(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      // Giữ cờ chặn click trong 1 tick rồi xóa
      setTimeout(() => {
        hasDraggedStripRef.current = false;
      }, 0);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  // Nếu người dùng vừa nắm kéo dải ngày thì chặn sự kiện click chọn nhầm vào nút bên dưới chuột
  const handleStripClickCapture = (event) => {
    if (hasDraggedStripRef.current) {
      event.preventDefault();
      event.stopPropagation();
      hasDraggedStripRef.current = false;
    }
  };

  // Kéo con trượt (thumb) hoặc bấm trực tiếp lên rãnh thanh trượt bằng chuột
  const handleTrackMouseDown = (event) => {
    if (event.button !== 0) return;
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    event.preventDefault();

    const trackRect = track.getBoundingClientRect();
    const maxScroll = Math.max(el.scrollWidth - el.clientWidth, 1);
    const thumbPx = (metrics.thumbWidthPct / 100) * trackRect.width;
    const usableTrackPx = Math.max(trackRect.width - thumbPx, 1);

    const isClickingThumb = Boolean(
      event.target.closest('[data-slider-thumb="true"]')
    );

    let dragStartX = event.clientX;
    let initialScroll = el.scrollLeft;

    // Nếu bấm lên vùng trống của rãnh -> nhảy con trượt tới ngay vị trí chuột rồi cho kéo tiếp luôn
    if (!isClickingThumb) {
      const clickOffset = event.clientX - trackRect.left - thumbPx / 2;
      const ratio = Math.min(1, Math.max(0, clickOffset / usableTrackPx));
      initialScroll = ratio * maxScroll;
      el.scrollLeft = initialScroll;
    }

    setIsDraggingThumb(true);

    const handleMouseMove = (moveEvent) => {
      const dx = moveEvent.clientX - dragStartX;
      const scrollDelta = (dx / usableTrackPx) * maxScroll;
      el.scrollLeft = Math.min(
        maxScroll,
        Math.max(0, initialScroll + scrollDelta)
      );
    };

    const handleMouseUp = () => {
      setIsDraggingThumb(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const fadeLeft = metrics.canScrollLeft ? "28px" : "0px";
  const fadeRight = metrics.canScrollRight ? "28px" : "0px";

  return (
    <div className={cn("min-w-0 select-none", className)}>
      <div className="relative min-w-0">
        {/* Vùng cuộn ngang có mép mờ dần khi còn mục khuất + hỗ trợ kéo thả chuột */}
        <div
          ref={scrollerRef}
          onMouseDown={handleStripMouseDown}
          onClickCapture={handleStripClickCapture}
          style={{
            "--fade-left": fadeLeft,
            "--fade-right": fadeRight,
            WebkitMaskImage:
              "linear-gradient(to right, transparent, #000 var(--fade-left), #000 calc(100% - var(--fade-right)), transparent)",
            maskImage:
              "linear-gradient(to right, transparent, #000 var(--fade-left), #000 calc(100% - var(--fade-right)), transparent)",
          }}
          className={cn(
            "scrollbar-clean overflow-x-auto py-0.5",
            metrics.isOverflowing &&
              (isDraggingStrip ? "cursor-grabbing" : "cursor-grab")
          )}
        >
          <div className={cn(contentClassName, "px-0.5")}>{children}</div>
        </div>

        {/* Nút mũi tên trái/phải dành cho máy dùng chuột (responsive.md R10) */}
        {showArrows && metrics.canScrollLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 hidden items-center any-pointer-fine:flex">
            <button
              type="button"
              aria-label="Trượt sang trái"
              title="Trượt sang trái"
              onClick={() => scrollByPage(-1)}
              className="pointer-events-auto inline-flex size-7 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground shadow-sm outline-hidden transition-colors hover:bg-button-hover"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
          </div>
        )}

        {showArrows && metrics.canScrollRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden items-center any-pointer-fine:flex">
            <button
              type="button"
              aria-label="Trượt sang phải"
              title="Trượt sang phải"
              onClick={() => scrollByPage(1)}
              className="pointer-events-auto inline-flex size-7 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground shadow-sm outline-hidden transition-colors hover:bg-button-hover"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {/* Thanh trượt ngang kéo bằng chuột (Mouse Slider Track & Draggable Thumb) */}
      {showSlider && metrics.isOverflowing && (
        <div
          ref={trackRef}
          onMouseDown={handleTrackMouseDown}
          role="presentation"
          title="Nhấn hoặc kéo thanh trượt để xem thêm các ngày"
          className="group relative mt-2 flex h-3 cursor-pointer items-center"
        >
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-foreground/8 transition-colors group-hover:bg-foreground/12">
            <div
              data-slider-thumb="true"
              style={{
                width: `${metrics.thumbWidthPct}%`,
                left: `${metrics.thumbLeftPct}%`,
              }}
              className={cn(
                "absolute inset-y-0 rounded-full transition-colors",
                isDraggingThumb
                  ? "bg-primary cursor-grabbing"
                  : "bg-foreground/30 group-hover:bg-foreground/45 hover:bg-primary cursor-grab"
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
}
