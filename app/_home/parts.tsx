// Small pieces the start screen and the Labs hub share.

export function Mark() {
  // Nerdy's cat, the same picture as the app's own icon (public/brand/nerdy-cat.png, from the rimline-cat icon kit).
  // A full square: the tile's rounded corners come from .home-mark.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="home-mark" src="/brand/nerdy-cat.png" width={30} height={30} alt="" aria-hidden="true" draggable={false} />
  );
}

export function Arrow({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3 8h10M9 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BackArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M13 8H3M7 4L3 8l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** the delay of the n-th part of the entrance */
export const rise = (n: number) =>
  ({ "--d": `${n * 45}ms` }) as React.CSSProperties;
