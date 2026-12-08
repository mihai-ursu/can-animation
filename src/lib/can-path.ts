// The ends of this single left-to-right track are beyond the viewport.
// Positive scroll moves toward the left end and wraps to the right end.
const stations = [
  // x, y, depth (0 = back), clockwise tilt
  [-0.24, 0.33, 0.00, -8],
  [0.075, 0.36, 0.02, -14],
  [0.16, 0.40, 0.30, 3],
  [0.28, 0.46, 0.70, 21],
  [0.42, 0.49, 0.92, 12],
  [0.58, 0.53, 1.00, -10],
  [0.75, 0.57, 0.82, -4],
  [0.90, 0.60, 0.43, 13],
  [1.24, 0.66, 0.00, 9],
];

const wrap = (value: number, length: number) => ((value % length) + length) % length;
export type GalleryMotion = { travel: number; pointerX: number; pointerY: number };

export function canPose(index: number, motion: GalleryMotion, portrait: boolean) {
  const end = stations.length - 1;
  const phase = wrap((index - motion.travel) * 2 + 5, end);
  const i = Math.floor(phase);
  const t = phase - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((offset) => stations[Math.max(0, Math.min(end, i + offset))]);
  const [x, y, distance, tilt] = b.map((value, k) =>
    value + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * value + 4 * c[k] - d[k]
      + t * (3 * value - a[k] - 3 * c[k] + d[k]))),
  );
  const depth = Math.max(0, Math.min(1, distance));
  const parallax = 0.004 + depth * 0.016;

  return {
    x: x + motion.pointerX * parallax,
    y: (portrait ? 0.50 + (y - 0.48) * 1.68 : y) + motion.pointerY * parallax,
    depth,
    height: (0.22 + 0.32 * depth) * 0.85,
    tilt: tilt + motion.pointerX * (1 + depth),
    pitch: 0.10 + depth * 0.14 + motion.pointerY * 0.045,
    yaw: -0.07 + 0.22 * Math.sin((phase - 5) * Math.PI / 4) + 0.12 * Math.sin(index * 2)
      + 0.23 * Math.sin(motion.travel * Math.PI / 2) + motion.pointerX * 0.095,
  };
}
