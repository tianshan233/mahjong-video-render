import { spring } from "remotion";

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutExpo(t: number): number {
  const c = clamp01(t);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

/** 100% 确定性伪随机（杜绝 Math.random() 导致的多进程帧闪烁） */
export function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

/** 100% 确定性高斯近似分布 [-1, 1] */
export function seededSigned(seed: number): number {
  return seededRandom(seed) * 2 - 1;
}

/** 纯函数物理弹簧（绝不在条件分支内调 React Hook，杜绝 Error #310） */
export function springSec(
  frame: number,
  fps: number,
  delaySec: number,
  config: { damping?: number; stiffness?: number; mass?: number } = {
    damping: 26,
    stiffness: 220,
    mass: 0.9,
  },
): number {
  const localFrame = frame - Math.round(delaySec * fps);
  if (localFrame <= 0) return 0;
  return spring({ frame: localFrame, fps, config });
}
