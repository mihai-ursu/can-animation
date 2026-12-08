"use client";

import dynamic from "next/dynamic";
import { useGalleryMotion } from "@/hooks/use-gallery-motion";
import { CircularBackdrop } from "./circular-backdrop";
import { ExploreHint } from "./explore-hint";
import { GalleryHeader } from "./gallery-header";
import { SceneBoundary } from "./scene-boundary";

const CanScene = dynamic(() => import("./can-scene"), { ssr: false });

export function SodaGallery() {
  const { stage, backdrop, ring, motion, redraw } = useGalleryMotion();

  return (
    <main
      ref={stage}
      aria-label="Dr Pepper can gallery"
      className="fixed inset-0 isolate h-dvh w-full cursor-grab touch-pinch-zoom overflow-hidden select-none active:cursor-grabbing"
    >
      <CircularBackdrop layer={backdrop} lettering={ring} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <SceneBoundary>
          <CanScene motion={motion} surfaceRef={stage} redrawRef={redraw} />
        </SceneBoundary>
      </div>
      <GalleryHeader />
      <ExploreHint />
    </main>
  );
}
