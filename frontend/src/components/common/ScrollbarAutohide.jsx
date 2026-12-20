import { useEffect } from "react";

export default function ScrollbarAutohide() {
  useEffect(() => {
    const timers = new WeakMap();

    const handleScroll = (event) => {
      const target =
        event.target === document
          ? document.documentElement
          : event.target;
      if (!(target instanceof Element)) return;

      target.classList.add("is-scrolling");

      const prevTimer = timers.get(target);
      if (prevTimer) {
        window.clearTimeout(prevTimer);
      }

      const nextTimer = window.setTimeout(() => {
        target.classList.remove("is-scrolling");
        timers.delete(target);
      }, 800);

      timers.set(target, nextTimer);
    };

    document.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });

    return () => {
      document.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, []);

  return null;
}
