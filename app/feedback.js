"use client";
import { useEffect, useRef, useState } from "react";
export function toast(message, error = false) {
  window.dispatchEvent(
    new CustomEvent("store-feedback", { detail: { message, error } }),
  );
}
export function flash(message) {
  try {
    sessionStorage.setItem("flash", message);
  } catch {}
}
export default function Feedback() {
  const ref = useRef(null),
    [notice, set] = useState({});
  useEffect(() => {
    let timer;
    function notify({ detail }) {
      clearTimeout(timer);
      set(detail);
      const node = ref.current;
      node.hidePopover?.();
      node.showPopover?.();
      timer = setTimeout(() => {
        node.hidePopover?.();
        set({});
      }, 3200);
    }
    window.addEventListener("store-feedback", notify);
    try {
      const msg = sessionStorage.getItem("flash");
      sessionStorage.removeItem("flash");
      if (msg) toast(msg);
    } catch {}
    return () => {
      clearTimeout(timer);
      window.removeEventListener("store-feedback", notify);
    };
  }, []);
  return (
    <div
      ref={ref}
      popover="manual"
      className="feedback"
      role="status"
      aria-live="polite"
    >
      {notice.message && (
        <span key={notice.message}>
          {notice.error ? "!" : "✓"}　{notice.message}
        </span>
      )}
    </div>
  );
}
export function useReveal(ref, items) {
  useEffect(() => {
    if (
      !window.IntersectionObserver ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !ref.current
    )
      return;
    const observer = new IntersectionObserver((entries) => {
      let i = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.animate(
          [
            { opacity: 0, transform: "translateY(32px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            duration: 600,
            delay: Math.min(i++, 5) * 120,
            easing: "cubic-bezier(.2,.7,.2,1)",
            fill: "backwards",
          },
        );
      }
    });
    ref.current
      .querySelectorAll(".tile,.card")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [ref, items]);
}
