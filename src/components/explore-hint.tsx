export function ExploreHint() {
  return (
    <p className="pointer-events-none absolute inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom))] flex items-center justify-center gap-3 text-paper sm:bottom-8">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        className="h-5 w-3.5"
      >
        <path d="M8 2v17m-5-5 5 5 5-5" />
      </svg>
      <span className="font-display text-[12px] font-semibold tracking-[0.095em] uppercase sm:text-[13px]">
        <span className="hidden sm:inline">Scroll to explore</span>
        <span className="sm:hidden">Swipe to explore</span>
      </span>
      <span className="sr-only">
        Use the arrow keys to move through the four cans.
      </span>
    </p>
  );
}
