import { Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, type RefObject } from "react";
import { Cans, type CansProps } from "./cans";

type CanSceneProps = CansProps & { surfaceRef?: RefObject<HTMLElement | null> };

export default function CanScene({ surfaceRef, ...props }: CanSceneProps) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 12], near: 0.1, far: 32, zoom: 100 }}
      dpr={[1, 1.75]}
      frameloop="demand"
      gl={{ alpha: true, antialias: true }}
      eventSource={surfaceRef}
      eventPrefix={surfaceRef ? "client" : undefined}
    >
      <Suspense fallback={null}>
        <Cans {...props} />
        {props.kind === "gallery" && <Stats showPanel={0} />}
      </Suspense>
    </Canvas>
  );
}
