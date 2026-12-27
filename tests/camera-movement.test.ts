import { describe, expect, it } from 'vitest';
import {
  computeCreativeFlyDelta,
  computeDefaultFlySpeed,
  computeFlyForward,
  computeHorizontalBasis,
  computeOrbitEye,
  computeOrbitZoomDistance,
  computeUpdatedFlySpeed,
  flyToOrbitState,
  normalizeWheelDelta,
  orbitToFlyState,
} from '../src/web/renderer/camera-math.ts';

describe('Camera & Movement Math (Orbit / Fly Regression Suite)', () => {
  it('preserves exact eye position and look ray across Orbit -> Fly -> Orbit transitions with zero teleport', () => {
    const startTarget: [number, number, number] = [32, 18, 44];
    const startYaw = 0.68;
    const startPitch = 0.52;
    const startDist = 95;

    const startEye = computeOrbitEye(startTarget, startYaw, startPitch, startDist);

    // 1. Orbit -> Fly
    const fly = orbitToFlyState(startTarget, startYaw, startPitch, startDist);
    expect(fly.flyPos[0]).toBeCloseTo(startEye[0], 6);
    expect(fly.flyPos[1]).toBeCloseTo(startEye[1], 6);
    expect(fly.flyPos[2]).toBeCloseTo(startEye[2], 6);

    const flyFwd = computeFlyForward(fly.flyYaw, fly.flyPitch);
    const toTarget = [
      (startTarget[0] - startEye[0]) / startDist,
      (startTarget[1] - startEye[1]) / startDist,
      (startTarget[2] - startEye[2]) / startDist,
    ];
    expect(flyFwd[0]).toBeCloseTo(toTarget[0], 5);
    expect(flyFwd[1]).toBeCloseTo(toTarget[1], 5);
    expect(flyFwd[2]).toBeCloseTo(toTarget[2], 5);

    // 2. Fly -> Orbit (even when currentDistance was 95 and raycast hit is 18 blocks ahead)
    const backOrbit = flyToOrbitState(fly.flyPos, fly.flyYaw, fly.flyPitch, startDist, 128, 18);
    expect(backOrbit.distance).toBeCloseTo(18, 6);

    const backEye = computeOrbitEye(
      backOrbit.target,
      backOrbit.yaw,
      backOrbit.pitch,
      backOrbit.distance
    );
    expect(backEye[0]).toBeCloseTo(fly.flyPos[0], 5);
    expect(backEye[1]).toBeCloseTo(fly.flyPos[1], 5);
    expect(backEye[2]).toBeCloseTo(fly.flyPos[2], 5);
  });

  it('maintains azimuth stability in Fly -> Orbit even when looking nearly straight down', () => {
    const flyPos: [number, number, number] = [10, 80, 10];
    const flyYaw = 1.23;
    const flyPitch = -1.47;

    const orbit = flyToOrbitState(flyPos, flyYaw, flyPitch, 60, 64, 25);
    const eye = computeOrbitEye(orbit.target, orbit.yaw, orbit.pitch, orbit.distance);
    expect(eye[0]).toBeCloseTo(flyPos[0], 4);
    expect(eye[1]).toBeCloseTo(flyPos[1], 4);
    expect(eye[2]).toBeCloseTo(flyPos[2], 4);
  });

  it('computes Minecraft Creative-style horizontal Fly movement with normalized diagonals and sprint boost', () => {
    // Facing +Z (South): flatForward = (0, 0, 1), screen right = (-1, 0, 0) West
    const basis = computeHorizontalBasis(0);
    expect(basis.flatForward[0]).toBeCloseTo(0, 6);
    expect(basis.flatForward[1]).toBe(0);
    expect(basis.flatForward[2]).toBeCloseTo(1, 6);
    expect(basis.right[0]).toBeCloseTo(-1, 6);
    expect(basis.right[1]).toBe(0);
    expect(basis.right[2]).toBeCloseTo(0, 6);

    // Pure forward never changes Y (even when looking downward in Creative Fly)
    const fwd = computeCreativeFlyDelta(0, { forward: 1, right: 0, vertical: 0 }, 10, 0.5);
    expect(fwd[0]).toBeCloseTo(0, 6);
    expect(fwd[1]).toBe(0);
    expect(fwd[2]).toBeCloseTo(5, 6);

    // Diagonal W+D is normalized to exact speed (not sqrt(2) * speed!)
    const diag = computeCreativeFlyDelta(0.4, { forward: 1, right: 1, vertical: 0 }, 10, 1);
    expect(Math.hypot(diag[0], diag[2])).toBeCloseTo(10, 5);
    expect(diag[1]).toBe(0);

    // Sprint boosts horizontal and vertical speed by 2.2x
    const boost = computeCreativeFlyDelta(0, { forward: 1, right: 0, vertical: 1, sprint: true }, 10, 0.5);
    expect(boost[2]).toBeCloseTo(11, 5);
    expect(boost[1]).toBeCloseTo(11, 5);
  });

  it('scales wheel zoom and fly speed smoothly for both trackpads and mouse wheels without exploding', () => {
    // 20 tiny trackpad scroll ticks (deltaY = 4px each, total 80px) should equal ~1 notched mouse tick (deltaY = 80px)
    let trackpadDist = 50;
    for (let i = 0; i < 20; i++) {
      trackpadDist = computeOrbitZoomDistance(trackpadDist, 4, 0, 64);
    }
    const mouseDist = computeOrbitZoomDistance(50, 80, 0, 64);
    expect(trackpadDist).toBeCloseTo(mouseDist, 5);
    expect(trackpadDist).toBeGreaterThan(52);
    expect(trackpadDist).toBeLessThan(65); // Never explodes 30x!

    // Line-mode wheel (Firefox) normalizes sensibly
    expect(normalizeWheelDelta(3, 1)).toBe(84);
    expect(normalizeWheelDelta(9999, 0)).toBe(240);

    // Fly speed adapts smoothly and stays bounded
    const smallBuildSpeed = computeDefaultFlySpeed(24);
    const megaBuildSpeed = computeDefaultFlySpeed(256);
    expect(smallBuildSpeed).toBeLessThan(megaBuildSpeed);
    expect(smallBuildSpeed).toBeGreaterThanOrEqual(7);
    expect(megaBuildSpeed).toBeLessThanOrEqual(26);

    const faster = computeUpdatedFlySpeed(12, -100, 0, 64);
    const slower = computeUpdatedFlySpeed(12, 100, 0, 64);
    expect(faster).toBeGreaterThan(12);
    expect(slower).toBeLessThan(12);
  });
});
