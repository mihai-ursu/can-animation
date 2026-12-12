import type { ThreeEvent } from "@react-three/fiber";
import { animate, type JSAnimation } from "animejs/animation";
import { useEffect, useRef } from "react";
import type { Group } from "three";

type CanModelProps = {
  model: Group;
  requestFrame: () => void;
  onSelect?: () => void;
  onHover?: (event: PointerEvent | null) => void;
};

export function CanModel({ model, requestFrame, onSelect, onHover }: CanModelProps) {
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

  function select(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (!(event.nativeEvent.target instanceof HTMLAnchorElement)) onSelect?.();
  }

  function hover(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    onHover?.(event.pointerType === "mouse" ? event.nativeEvent : null);
  }

  return (
    <group
      onPointerOver={spinOnHover}
      onPointerMove={onHover && hover}
      onPointerOut={onHover && (() => onHover(null))}
      onClick={onSelect && select}
    >
      <primitive object={model} />
    </group>
  );
}
