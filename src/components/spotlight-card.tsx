"use client";

import { useRef } from "react";

type Props = {
  className?: string;
  children: React.ReactNode;
};

/**
 * Lightweight wrapper that tracks the pointer and exposes --mx/--my
 * so a soft radial spotlight can follow the cursor (transform/opacity-free
 * background position only, no layout thrash).
 */
export default function SpotlightCard({ className = "", children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  function handlePointerLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "0%");
  }

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`spotlight-card ${className}`}
    >
      <span className="spotlight-glow" aria-hidden="true" />
      {children}
    </div>
  );
}
