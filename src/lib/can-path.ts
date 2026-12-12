type TrackStation = {
  x: number;
  y: number;
  depth: number;
  tiltDegrees: number;
};

// Normalized viewport coordinates increase rightward and downward. Depth runs
// from back (0) to front (1), and positive tilt is clockwise. Both ends are offscreen.
const stations: readonly TrackStation[] = [
  { x: -0.24, y: 0.33, depth: 0.00, tiltDegrees: -8 },
  { x: 0.075, y: 0.36, depth: 0.02, tiltDegrees: -14 },
  { x: 0.16, y: 0.40, depth: 0.30, tiltDegrees: 3 },
  { x: 0.28, y: 0.46, depth: 0.70, tiltDegrees: 21 },
  { x: 0.42, y: 0.49, depth: 0.92, tiltDegrees: 12 },
  { x: 0.58, y: 0.53, depth: 1.00, tiltDegrees: -10 },
  { x: 0.75, y: 0.57, depth: 0.82, tiltDegrees: -4 },
  { x: 0.90, y: 0.60, depth: 0.43, tiltDegrees: 13 },
  { x: 1.24, y: 0.66, depth: 0.00, tiltDegrees: 9 },
];

const firstCanTrackPosition = 5;
const trackSegmentCount = stations.length - 1;
const segmentsPerHalfLoop = trackSegmentCount / 2;

const portraitFraming = { trackAnchorY: 0.48, viewportAnchorY: 0.50, verticalStretch: 1.68 };
const pointerParallax = { atBack: 0.004, depthGain: 0.016 };
const canHeight = { atBack: 0.22, depthGain: 0.32, scale: 0.85 };

const pointerTiltDegrees = { atBack: 1, depthGain: 1 };
const pitchRadians = { atBack: 0.10, depthGain: 0.14, pointerGain: 0.045 };
const yawRadians = {
  base: -0.07,
  trackAmplitude: 0.22,
  canIndexAmplitude: 0.12,
  canIndexPhaseStep: 2,
  travelAmplitude: 0.23,
  pointerGain: 0.095,
};

const wrap = (value: number, period: number) => ((value % period) + period) % period;

function catmullRom(
  previous: number,
  start: number,
  end: number,
  next: number,
  progress: number,
) {
  const linear = end - previous;
  const quadratic = 2 * previous - 5 * start + 4 * end - next;
  const cubic = 3 * start - previous - 3 * end + next;

  return start + 0.5 * progress * (linear + progress * (quadratic + progress * cubic));
}

function sampleTrack(trackPosition: number): TrackStation {
  const segmentIndex = Math.floor(trackPosition);
  const progress = trackPosition - segmentIndex;

  // Repeat the endpoint when a neighboring station would fall outside the track.
  const previous = stations[Math.max(0, segmentIndex - 1)];
  const start = stations[segmentIndex];
  const end = stations[segmentIndex + 1];
  const next = stations[Math.min(trackSegmentCount, segmentIndex + 2)];

  const interpolate = (field: keyof TrackStation) =>
    catmullRom(previous[field], start[field], end[field], next[field], progress);

  return {
    x: interpolate("x"),
    y: interpolate("y"),
    depth: interpolate("depth"),
    tiltDegrees: interpolate("tiltDegrees"),
  };
}

export type GalleryMotion = {
  travel: number; // In can spacings. Positive travel moves toward the left end.
  // Pointer coordinates are zero at the center and reach ±1 at the viewport edges.
  pointerX: number;
  pointerY: number;
};

export function canPose(index: number, count: number, { travel, pointerX, pointerY }: GalleryMotion, portrait: boolean) {
  const trackSegmentsPerCan = trackSegmentCount / count;
  const travelPerHalfLoop = count / 2;
  const trackPosition = wrap(
    (index - travel) * trackSegmentsPerCan + firstCanTrackPosition,
    trackSegmentCount,
  );
  const station = sampleTrack(trackPosition);
  const depth = Math.max(0, Math.min(1, station.depth));
  const viewportY = portrait
    ? portraitFraming.viewportAnchorY
      + (station.y - portraitFraming.trackAnchorY) * portraitFraming.verticalStretch
    : station.y;
  const parallax = pointerParallax.atBack + depth * pointerParallax.depthGain;
  const pointerTilt = pointerX * (pointerTiltDegrees.atBack + depth * pointerTiltDegrees.depthGain);

  // The track and travel yaw waves each complete one cycle per loop.
  const trackYaw = yawRadians.trackAmplitude * Math.sin(
    (trackPosition - firstCanTrackPosition) * Math.PI / segmentsPerHalfLoop,
  );
  const canIndexYaw = yawRadians.canIndexAmplitude * Math.sin(index * yawRadians.canIndexPhaseStep);
  const travelYaw = yawRadians.travelAmplitude * Math.sin(travel * Math.PI / travelPerHalfLoop);

  return {
    x: station.x + pointerX * parallax,
    y: viewportY + pointerY * parallax,
    depth,
    height: (canHeight.atBack + canHeight.depthGain * depth) * canHeight.scale,
    tilt: station.tiltDegrees + pointerTilt,
    pitch: pitchRadians.atBack + depth * pitchRadians.depthGain + pointerY * pitchRadians.pointerGain,
    yaw: yawRadians.base + trackYaw + canIndexYaw + travelYaw + pointerX * yawRadians.pointerGain,
  };
}
