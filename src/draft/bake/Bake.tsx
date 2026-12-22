// S05 比武预览：独立合成，渲 S05 时长；不进正片
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Ground, C, FPS} from '../kit';
import {S05_codex} from './codex';
import {S05_helium} from './helium';
import {S05_claude} from './claude';
import {S05_hydrogen} from './hydrogen';
import {S05_neon} from './neon';
const MAP: Record<string, React.FC<{t: number; frame: number}>> = {codex: S05_codex, helium: S05_helium, claude: S05_claude, hydrogen: S05_hydrogen, neon: S05_neon};
export const Bake: React.FC<{who: string}> = ({who}) => {
  const f = useCurrentFrame(); const Comp = MAP[who];
  return <AbsoluteFill style={{background: C.bg}}><Ground frame={f} />{Comp && <Comp t={f / FPS} frame={f} />}</AbsoluteFill>;
};
