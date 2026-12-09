import { createAnimatable } from "animejs/animatable";
import { useEffect, useRef } from "react";
import type { GalleryMotion } from "@/lib/can-path";

const travelDuration = 560;
const scrollDuration = 3400;
const dragDuration = 145;
const parallaxDuration = 460;

export function useGalleryMotion() {
  const stage = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGGElement>(null);
  const motion = useRef<GalleryMotion>({ travel: 0, pointerX: 0, pointerY: 0 });
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!stage.current) return;
    const surface = stage.current;

    const state = motion.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target = state.travel;
    let drag: { id: number; x: number; y: number; start: number } | null = null;

    function draw() {
      if (backdrop.current) {
        backdrop.current.style.transform = `translate3d(${-state.pointerX * 9}px, ${-state.pointerY * 6}px, 0)`;
      }
      if (ring.current) {
        ring.current.style.translate = `${state.pointerX * 12}px ${state.pointerY * 8}px`;
        ring.current.style.transform = `rotate(${state.travel * 6}deg)`;
      }
      redraw.current?.();
    }

    const tween = createAnimatable(state, {
      travel: travelDuration,
      pointerX: parallaxDuration,
      pointerY: parallaxDuration,
      ease: "outCubic",
    });
    // Each retargeted property must redraw through its own final frame.
    for (const animation of Object.values(tween.animations)) {
      animation.onRender = draw;
    }

    function move(next: number, duration = travelDuration, ease = "outCubic") {
      target = next;
      tween.travel(next, preference.matches ? 0 : duration, ease);
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? surface.clientHeight
            : 1;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      move(
        target + (delta * unit) / Math.max(360, surface.clientWidth * 0.42),
        scrollDuration,
        "outExpo",
      );
    }

    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
          event.preventDefault();
          move(Math.round(target) + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
          event.preventDefault();
          move(Math.round(target) - 1);
          break;
      }
    }

    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      move(state.travel, 0);
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: state.travel,
      };
      surface.setPointerCapture(event.pointerId);
    }

    function pointer(event: PointerEvent) {
      const { clientWidth, clientHeight } = surface;
      if (drag?.id === event.pointerId) {
        const dx = drag.x - event.clientX;
        const dy = drag.y - event.clientY;
        const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
        move(
          drag.start + delta / Math.max(180, clientWidth * 0.34),
          dragDuration,
        );
      } else if (event.pointerType === "mouse" && !preference.matches) {
        tween.pointerX((event.clientX / clientWidth) * 2 - 1);
        tween.pointerY((event.clientY / clientHeight) * 2 - 1);
      }
    }

    function release(event: PointerEvent) {
      if (drag?.id === event.pointerId) drag = null;
    }

    function center() {
      const duration = preference.matches ? 0 : parallaxDuration;
      tween.pointerX(0, duration);
      tween.pointerY(0, duration);
    }

    function preferenceChanged() {
      if (preference.matches) move(target, 0);
      center();
    }

    draw();
    surface.addEventListener("wheel", wheel, { passive: false });
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", pointer);
    surface.addEventListener("lostpointercapture", release);
    surface.addEventListener("pointerleave", center);
    preference.addEventListener("change", preferenceChanged);
    window.addEventListener("keydown", key);
    return () => {
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", pointer);
      surface.removeEventListener("lostpointercapture", release);
      surface.removeEventListener("pointerleave", center);
      preference.removeEventListener("change", preferenceChanged);
      window.removeEventListener("keydown", key);
      tween.revert();
    };
  }, []);

  return { stage, backdrop, ring, motion, redraw };
}
