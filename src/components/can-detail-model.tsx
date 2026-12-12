"use client";

import dynamic from "next/dynamic";
import type { CanVariant } from "@/lib/can-variants";
import { SceneBoundary } from "./scene-boundary";

const CanScene = dynamic(() => import("./can-scene"), { ssr: false });

export function CanDetailModel({ variant }: { variant: CanVariant }) {
  return (
    <div aria-hidden="true" className="h-[min(54svh,32rem)] w-full sm:h-[min(68svh,42rem)]">
      <SceneBoundary>
        <CanScene kind="detail" variant={variant} />
      </SceneBoundary>
    </div>
  );
}
