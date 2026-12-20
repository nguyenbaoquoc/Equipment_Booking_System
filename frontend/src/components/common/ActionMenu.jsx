import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { cn } from "../../utils/cn";

export default function ActionMenu({
  triggerLabel = "Thao tác",
  items = [],
  align = "right",
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: "bottom" });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const visibleItems = items.filter(Boolean);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const menuEl = menuRef.current;
    const menuWidth = menuEl ? menuEl.offsetWidth : 216;
    const menuHeight = menuEl ? menuEl.offsetHeight : 180;

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < Math.max(menuHeight + 12, 200) && rect.top > menuHeight + 12;

    const top = openUpward
      ? Math.max(8, rect.top - menuHeight - 6)
      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 6);

    let left = align === "right" ? rect.right - menuWidth : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));

    setCoords({
      top,
      left,
      placement: openUpward ? "top" : "bottom",
    });
  }, [open, align, visibleItems.length]);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  // Chia nhóm các mục theo dividerBefore để mỗi nhóm nằm trong px-1, vạch chia chạm 2 mép
  const groups = [];
  let currentGroup = [];
  for (const item of visibleItems) {
    if (item.dividerBefore && currentGroup.length > 0) {
      groups.push(currentGroup);
      currentGroup = [];
    }
    currentGroup.push(item);
  }
  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        title={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-lg text-muted outline-hidden transition-colors hover:bg-foreground/8 hover:text-foreground",
          open && "bg-foreground/8 text-foreground"
        )}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className={cn(
              "fixed z-50 min-w-52 rounded-2xl border border-border bg-surface-overlay py-1 shadow-popover",
              coords.placement === "top" ? "origin-bottom" : "origin-top"
            )}
          >
            {groups.map((group, groupIdx) => (
              <Fragment key={groupIdx}>
                {groupIdx > 0 && <hr className="my-1 border-border" />}
                <div className="flex flex-col gap-1 px-1">
                  {group.map((item) => {
                    const Icon = item.icon;
                    const itemClasses = cn(
                      "group flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm outline-hidden transition-colors",
                      item.disabled &&
                        "cursor-not-allowed opacity-45 pointer-events-none",
                      item.danger
                        ? "text-foreground hover:bg-rose-500/10 hover:text-rose-700 focus-visible:bg-rose-500/10 focus-visible:text-rose-700"
                        : "text-foreground hover:bg-item-hover focus-visible:bg-item-hover"
                    );

                    const iconClasses = cn(
                      "size-4 shrink-0 transition-colors",
                      item.danger
                        ? "text-muted group-hover:text-rose-700 group-focus-visible:text-rose-700"
                        : "text-muted group-hover:text-foreground"
                    );

                    if (item.to) {
                      return (
                        <Link
                          key={item.key}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setOpen(false)}
                          className={itemClasses}
                        >
                          {Icon && <Icon className={iconClasses} aria-hidden />}
                          <span className="min-w-0 flex-1">{item.label}</span>
                        </Link>
                      );
                    }

                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpen(false);
                          if (item.onClick) item.onClick();
                        }}
                        className={itemClasses}
                      >
                        {Icon && <Icon className={iconClasses} aria-hidden />}
                        <span className="min-w-0 flex-1">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </Fragment>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
