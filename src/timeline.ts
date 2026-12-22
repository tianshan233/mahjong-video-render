import { AUDIO_DURATION_SEC, DROP1_SEC, BREAK_SEC, DROP2_SEC } from "./audioEnvelope";

export const VIDEO_FPS = 60;
export const VIDEO_DURATION_SEC = AUDIO_DURATION_SEC; // 86.0s
export const VIDEO_TOTAL_FRAMES = Math.round(VIDEO_DURATION_SEC * VIDEO_FPS); // 5160

export interface ActDef {
  id: number;
  duration: number;
  color: string;
  startSec: number;
  endSec: number;
  title: string;
  subtitle: string;
  tag: string;
}

const base = {
  bgDeep: "#07090E",
  bgMid: "#0E121B",
  cyan: "#38BDF8",
  cyanBright: "#7DD3FC",
  gold: "#E5C16C",
  goldHot: "#FDE68A",
  orange: "#F28C38",
  crimson: "#F43F5E",
  emerald: "#34D399",
  ivory: "#F4F1E8",
  slate: "#94A3B8",
} as const;

export const PALETTE = {
  ...base,
  skyBlue: base.cyan,
  skyWarmGold: base.gold,
  warmGold: base.gold,
  emeraldGreen: base.emerald,
  riskRed: base.crimson,
  criticalRed: base.crimson,
  goldBright: base.goldHot,
  brightGold: base.goldHot,
  brightCyan: base.cyanBright,
  industrialOrange: base.orange,
  engineBlue: base.cyan,
  blue: base.cyan,
  red: base.crimson,
} as const;

export const ACTS: readonly ActDef[] = [
  {
    id: 1,
    color: PALETTE.gold,
    startSec: 0.0,
    endSec: DROP1_SEC, // 15.74s
    title: "信息迷雾",
    subtitle: "136 张牌 · 102 张未知 · 34,408 维离散宇宙",
    tag: "ACT 01 // THE FOG OF WAR",
  },
  {
    id: 2,
    color: PALETTE.cyan,
    startSec: DROP1_SEC,
    endSec: 30.0,
    title: "张量风暴",
    subtitle: "1012 × 34 特征场 · Conv1d 残差主干 · Mask[46]",
    tag: "ACT 02 // TENSOR CONV STORM",
  },
  {
    id: 3,
    color: PALETTE.emerald,
    startSec: 30.0,
    endSec: BREAK_SEC, // 45.8s
    title: "天眼老师",
    subtitle: "Oracle-L2 无偏特权蒸馏 · 天眼坍缩为盲眼直觉",
    tag: "ACT 03 // BLINDFOLDED ORACLE",
  },
  {
    id: 4,
    color: PALETTE.crimson,
    startSec: BREAK_SEC,
    endSec: DROP2_SEC, // 64.43s
    title: "读牌觉醒",
    subtitle: "AKASHA v3 BeliefNet · 51 × 34 三家暗牌雷达",
    tag: "ACT 04 // BELIEF RADAR",
  },
  {
    id: 5,
    color: PALETTE.goldHot,
    startSec: DROP2_SEC,
    endSec: 75.5,
    title: "三核加冕",
    subtitle: "3-Seed King × FP16 零损压缩 · 1917 Elo",
    tag: "ACT 05 // TRI-CORE FUSION",
  },
  {
    id: 6,
    color: PALETTE.cyanBright,
    startSec: 75.5,
    endSec: VIDEO_DURATION_SEC, // 86.0s
    title: "MahjongCopilot-NG",
    subtitle: "Rust 原生单核 · 跨三端 · 四区透明 HUD 决胜",
    tag: "ACT 06 // STEEL DESCENT",
  },
].map(act => ({ ...act, duration: act.endSec - act.startSec }));

export function secToFrame(sec: number, fps = VIDEO_FPS): number {
  return Math.round(sec * fps);
}

export function getActAtSec(t: number): ActDef {
  for (let i = ACTS.length - 1; i >= 0; i--) {
    if (t >= ACTS[i].startSec) return ACTS[i];
  }
  return ACTS[0];
}
