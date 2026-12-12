"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useGalleryMotion } from "@/hooks/use-gallery-motion";
import { canHref, canVariants, type CanVariant } from "@/lib/can-variants";
import { CircularBackdrop } from "./circular-backdrop";
import { ExploreHint } from "./explore-hint";
import { GalleryHeader } from "./gallery-header";
import { SceneBoundary } from "./scene-boundary";

const CanScene = dynamic(() => import("./can-scene"), { ssr: false });

export function SodaGallery() {
  const router = useRouter();
  const { stage, ring, motion, setRedraw, consumeCanClick, hoverLink } = useGalleryMotion();
  const hoverTarget = useRef<HTMLDivElement>(null);
  const hoverPill = useRef<HTMLDivElement>(null);
  const [hoveredCan, setHoveredCan] = useState<CanVariant | null>(null);

  function openCan(variant: CanVariant) {
    if (!consumeCanClick()) return;
    setHoveredCan(null);
    router.push(canHref(variant));
  }

  function hoverCan(variant: CanVariant, event: PointerEvent | null) {
    if (!event || (event.target !== stage.current && event.target !== hoverLink.current)) {
      setHoveredCan((previous) => previous === variant ? null : previous);
      return;
    }

    const target = hoverTarget.current;
    const pill = hoverPill.current;
    if (!target || !pill || !stage.current) return;
    const position = `${event.clientX}px ${event.clientY}px`;
    target.style.translate = position;
    pill.dataset.follow = String(hoveredCan !== null);
    pill.dataset.left = String(stage.current.clientWidth - event.clientX < 132);
    pill.style.translate = position;
    setHoveredCan(variant);
  }

  return (
    <main
      ref={stage}
      aria-label="Dr Pepper can gallery"
      className="fixed inset-0 isolate h-dvh w-full cursor-grab touch-pinch-zoom overflow-hidden select-none active:cursor-grabbing"
      onPointerLeave={() => setHoveredCan(null)}
    >
      <CircularBackdrop lettering={ring} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <SceneBoundary>
          <CanScene
            kind="gallery"
            motion={motion}
            surfaceRef={stage}
            setRedraw={setRedraw}
            onSelect={openCan}
            onHover={hoverCan}
          />
        </SceneBoundary>
      </div>
      <GalleryHeader />
      <div ref={hoverTarget} className="pointer-events-none absolute top-0 left-0 z-10">
        {hoveredCan && (
          <Link
            ref={hoverLink}
            href={canHref(hoveredCan)}
            draggable={false}
            tabIndex={-1}
            aria-label={`See ${hoveredCan.name}`}
            className="pointer-events-auto absolute -top-5 -left-5 size-10 cursor-pointer active:cursor-grabbing"
            onClick={(event) => {
              if (!consumeCanClick()) event.preventDefault();
            }}
            onNavigate={() => setHoveredCan(null)}
          />
        )}
      </div>
      <div
        ref={hoverPill}
        aria-hidden="true"
        data-visible={hoveredCan !== null}
        className="group pointer-events-none absolute top-0 left-0 z-10 ease-out motion-safe:data-[follow=true]:transition-[translate] motion-safe:data-[follow=true]:duration-150"
      >
        <span className="absolute top-0 left-3 origin-left -translate-y-1/2 scale-90 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-cherry opacity-0 shadow-sm transition-[opacity,scale] duration-150 ease-out group-data-[left=true]:right-3 group-data-[left=true]:left-auto group-data-[left=true]:origin-right group-data-[visible=true]:scale-100 group-data-[visible=true]:opacity-100 motion-reduce:transition-none">
          See product
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom))] flex flex-col items-center gap-3 px-4 sm:bottom-8">
        <ExploreHint />
        <nav aria-label="Can variants" className="pointer-events-auto flex flex-wrap justify-center gap-x-4 gap-y-1 rounded-2xl bg-cherry px-4 py-2 text-sm text-paper">
          {canVariants.map((variant) => (
            <Link key={variant.slug} href={canHref(variant)} className="rounded whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
              {variant.name}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
