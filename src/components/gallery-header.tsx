import Image from "next/image";
import logo from "@/assets/dr-pepper-logo.svg";

export function GalleryHeader() {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-[4%] flex justify-center">
      <h1 className="sr-only">Dr Pepper — The Original</h1>
      <Image
        src={logo}
        alt="Dr Pepper"
        preload
        unoptimized
        draggable={false}
        width={142}
        height={92}
        className="h-auto w-[clamp(98px,10.4vw,160px)]"
      />
    </header>
  );
}
