"use client";

import { createAnimatable } from "animejs/animatable";
import { clamp } from "animejs/utils";
import { useEffect, useRef, type ReactNode } from "react";

const duration = 460;

type ParallaxProps = {
  children: ReactNode;
  className?: string;
  /** Maximum offset per axis in pixels. Negative values reverse the direction. */
  depth: number;
};

export function Parallax({ children, className, depth }: ParallaxProps) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = layer.current;
    if (!element || depth === 0) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const offset = { x: 0, y: 0 };
    const tween = createAnimatable(offset, { x: duration, y: duration, ease: "outCubic" });

    for (const animation of Object.values(tween.animations)) {
      animation.onRender = () => {
        element.style.translate = `${offset.x}px ${offset.y}px`;
      };
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || preference.matches) return;
      const x = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
      const y = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
      tween.x(x * depth);
      tween.y(y * depth);
    }

    function center() {
      const resetDuration = preference.matches ? 0 : duration;
      tween.x(0, resetDuration);
      tween.y(0, resetDuration);
    }

    const viewport = document.documentElement;
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", center);
    viewport.addEventListener("pointerleave", center);
    preference.addEventListener("change", center);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", center);
      viewport.removeEventListener("pointerleave", center);
      preference.removeEventListener("change", center);
      tween.revert();
      element.style.removeProperty("translate");
    };
  }, [depth]);

  return (
    <div ref={layer} className={className}>
      {children}
    </div>
  );
}
