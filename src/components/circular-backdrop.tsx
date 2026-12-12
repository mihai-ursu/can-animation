import Image from "next/image";
import type { Ref } from "react";
import polygon from "@/assets/polygon.svg";
import { Parallax } from "./parallax";

const radius = 421;
const arc = `a ${radius} ${radius} 0 1 1`;
const circlePath = `M ${500 - radius} 500 ${arc} ${2 * radius} 0 ${arc} ${-2 * radius} 0 Z`;
// SVG engines apply length adjustment at different levels of text-on-path layout.
const fitToCircle = {
  textLength: 2 * Math.PI * radius,
  lengthAdjust: "spacing",
} as const;

export function CircularBackdrop({
  lettering,
}: {
  lettering: Ref<SVGGElement>;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute top-[48%] left-1/2 w-[max(82vw,102svh)] -translate-x-1/2 max-sm:top-[56%] max-sm:w-[130vw]">
        <Parallax depth={-6}>
          <Image
            src={polygon}
            alt=""
            width={700}
            height={700}
            unoptimized
            loading="eager"
            draggable={false}
            className="block h-auto w-full -rotate-12"
          />
        </Parallax>
        <div className="absolute top-1/2 left-1/2 w-[max(60vw,68svh)] -translate-1/2 max-sm:w-[81.6vw]">
          <Parallax depth={-12}>
            <svg
              viewBox="0 0 1000 1000"
              className="block h-auto w-full overflow-visible text-rose"
            >
              <defs>
                <path id="letter-circle" d={circlePath} />
              </defs>
              <g ref={lettering} className="origin-center">
                <text
                  {...fitToCircle}
                  className="fill-current font-display text-[87px] whitespace-pre"
                >
                  <textPath href="#letter-circle" {...fitToCircle}>
                    {"DR PEPPER · ORIGINAL BLEND · 23 FLAVORS · EST. 1885 · "}
                  </textPath>
                </text>
              </g>
            </svg>
          </Parallax>
        </div>
      </div>
    </div>
  );
}
