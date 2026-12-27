import type { Vec3 } from '../../core/types.ts';

export const MIN_CAMERA_PITCH = -1.48;
export const MAX_CAMERA_PITCH = 1.48;

export function clampPitch(pitch: number): number {
  return Math.max(MIN_CAMERA_PITCH, Math.min(MAX_CAMERA_PITCH, pitch));
}

export function computeOrbitEye(
  target: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number
): [number, number, number] {
  const cosP = Math.cos(pitch);
  return [
    target[0] + distance * cosP * Math.sin(yaw),
    target[1] + distance * Math.sin(pitch),
    target[2] + distance * cosP * Math.cos(yaw),
  ];
}

export function computeFlyForward(flyYaw: number, flyPitch: number): [number, number, number] {
  const cosP = Math.cos(flyPitch);
  return [
    cosP * Math.sin(flyYaw),
    Math.sin(flyPitch),
    cosP * Math.cos(flyYaw),
  ];
}

/**
 * Gimbal-lock-free horizontal basis vectors derived directly from flyYaw.
 * At flyYaw = 0 (looking +Z South), flatForward = (0, 0, 1) and screenRight = (-1, 0, 0) West.
 */
export function computeHorizontalBasis(flyYaw: number): {
  flatForward: [number, number, number];
  right: [number, number, number];
} {
  const sinY = Math.sin(flyYaw);
  const cosY = Math.cos(flyYaw);
  return {
    flatForward: [sinY, 0, cosY],
    right: [-cosY, 0, sinY],
  };
}

/**
 * Seamless Orbit -> Fly transition that preserves the exact eye position and look direction.
 */
export function orbitToFlyState(
  target: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number
): {
  flyPos: [number, number, number];
  flyYaw: number;
  flyPitch: number;
} {
  const eye = computeOrbitEye(target, yaw, pitch, distance);
  const dx = target[0] - eye[0];
  const dy = target[1] - eye[1];
  const dz = target[2] - eye[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) {
    return {
      flyPos: eye,
      flyYaw: yaw + Math.PI,
      flyPitch: clampPitch(-pitch),
    };
  }
  const nx = dx / len;
  const ny = dy / len;
  const nz = dz / len;
  return {
    flyPos: eye,
    flyYaw: Math.atan2(nx, nz),
    flyPitch: clampPitch(Math.asin(Math.max(-0.9999, Math.min(0.9999, ny)))),
  };
}

/**
 * Seamless Fly/Walk -> Orbit transition that places the orbit pivot along the current
 * look ray AND updates `distance` to match, guaranteeing zero camera jump/slingshot!
 */
export function flyToOrbitState(
  flyPos: readonly [number, number, number],
  flyYaw: number,
  flyPitch: number,
  currentDistance: number,
  maxDim: number,
  hitDistance?: number | null
): {
  target: [number, number, number];
  yaw: number;
  pitch: number;
  distance: number;
} {
  const forward = computeFlyForward(flyYaw, flyPitch);
  const maxAllowedDist = Math.max(40, maxDim * 2.2);
  const fallbackDist = Math.max(4, Math.min(currentDistance, Math.max(18, maxDim * 0.6)));
  const focusDist =
    hitDistance !== undefined && hitDistance !== null && Number.isFinite(hitDistance) && hitDistance >= 2
      ? Math.max(2.5, Math.min(maxAllowedDist, hitDistance))
      : fallbackDist;

  const target: [number, number, number] = [
    flyPos[0] + forward[0] * focusDist,
    flyPos[1] + forward[1] * focusDist,
    flyPos[2] + forward[2] * focusDist,
  ];
  const pitch = clampPitch(-flyPitch);
  // Derive yaw directly from flyYaw + PI so vertical views (pitch near +-PI/2) never lose azimuth!
  const yaw = flyYaw + Math.PI;
  return {
    target,
    yaw,
    pitch,
    distance: focusDist,
  };
}

/**
 * Normalize browser WheelEvent deltaY across pixel, line, and page modes and clamp spikes
 * so laptop trackpads (many tiny events) and notched mice both feel silky and proportional.
 */
export function normalizeWheelDelta(deltaY: number, deltaMode: number): number {
  let px = deltaY;
  if (deltaMode === 1) {
    // DOM_DELTA_LINE
    px = deltaY * 28;
  } else if (deltaMode === 2) {
    // DOM_DELTA_PAGE
    px = deltaY * 240;
  }
  return Math.max(-240, Math.min(240, px));
}

export function computeOrbitZoomDistance(
  currentDistance: number,
  deltaY: number,
  deltaMode: number,
  maxDim: number
): number {
  const norm = normalizeWheelDelta(deltaY, deltaMode);
  const factor = Math.exp(norm * 0.0014);
  const maxDist = Math.max(260, maxDim * 3.0);
  return Math.max(1.5, Math.min(maxDist, currentDistance * factor));
}

export function computeDefaultFlySpeed(maxDim: number): number {
  return Math.max(7, Math.min(26, Math.round(maxDim * 0.25 * 2) / 2));
}

export function computeUpdatedFlySpeed(
  currentSpeed: number,
  deltaY: number,
  deltaMode: number,
  maxDim: number
): number {
  const norm = normalizeWheelDelta(deltaY, deltaMode);
  const factor = Math.exp(-norm * 0.0012);
  const maxSpeed = Math.max(60, maxDim * 0.5);
  return Math.max(2.5, Math.min(maxSpeed, currentSpeed * factor));
}

/**
 * Compute Minecraft Creative-style normalized Fly displacement:
 * - Forward/Back & Left/Right glide horizontally (never diving through floors when looking down)
 * - Diagonal WASD is normalized so strafing + forward is 1.0x speed (not 1.414x)
 * - Up/Down moves strictly vertically along world +Y/-Y
 */
export function computeCreativeFlyDelta(
  flyYaw: number,
  input: {
    forward: number; // -1..1
    right: number; // -1..1
    vertical: number; // -1..1
    sprint?: boolean;
  },
  baseSpeed: number,
  dt: number
): Vec3 {
  const { flatForward, right } = computeHorizontalBasis(flyYaw);
  let hx = flatForward[0] * input.forward + right[0] * input.right;
  let hz = flatForward[2] * input.forward + right[2] * input.right;
  const hLen = Math.hypot(hx, hz);
  if (hLen > 1e-6) {
    hx /= hLen;
    hz /= hLen;
  }
  const speed = baseSpeed * (input.sprint ? 2.2 : 1.0) * dt;
  const vy = Math.max(-1, Math.min(1, input.vertical)) * speed;
  return [hx * speed, vy, hz * speed];
}
