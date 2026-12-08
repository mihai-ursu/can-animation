import type { ThreeEvent } from "@react-three/fiber";
import { animate, type JSAnimation } from "animejs/animation";
import { useEffect, useRef } from "react";
import type { Group } from "three";

type CanModelProps = { model: Group; requestFrame: () => void };

export function CanModel({ model, requestFrame }: CanModelProps) {
  const spin = useRef<JSAnimation | null>(null);

  useEffect(() => {
    return () => {
      spin.current?.revert();
      spin.current = null;
    };
  }, [model]);

  function spinOnHover(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    if (
      event.pointerType === "touch" ||
      event.buttons ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (spin.current && !spin.current.completed)
    ) return;

    spin.current = animate(model.rotation, {
      y: [0, Math.PI * 2],
      duration: 1100,
      ease: "inOutCubic",
      onRender: requestFrame,
    });
  }

  return (
    <group onPointerOver={spinOnHover}>
      <primitive object={model} />
    </group>
  );
}
