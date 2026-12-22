// S23 退远：写实牌桌缓缓升高；叠加层依次退去（HUD → 柱子 → 矩阵）；对家/上下家盖牌上一层很淡的淡紫微光（亮度减半，v5.1 #9）
import React from 'react';
import {Seq} from './_real';
import {C, win, ramp, shotDur} from '../kit';
export const S23: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S23');
  const ghost = (k: number) => .22 * (1 - ramp(t, .3 + k * 1.2, 1.0));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, D, .6, .9)}}>
      <Seq dir="draft_real/S23" prefix="REAL_S23_" t={t} n={199} />
      {/* 底部暗罩：保证字幕不压白桌沿 */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 300, background: 'linear-gradient(180deg, rgba(7,8,11,0), rgba(7,8,11,.78))'}} />
      {/* 退去的叠加层（残影） */}
      <div style={{position: 'absolute', right: 96, top: 58, width: 300, height: 90, border: `1px solid ${C.hud}`, opacity: ghost(0)}} />
      <div style={{position: 'absolute', left: 560, top: 380, width: 800, height: 260, display: 'flex', gap: 10, alignItems: 'flex-end', opacity: ghost(1)}}>
        {Array.from({length: 14}).map((_, i) => <div key={i} style={{flex: 1, height: 60 + (i * 37) % 160, border: `1px solid ${C.glassEdge}`}} />)}
      </div>
      <div style={{position: 'absolute', left: 700, top: 200, width: 520, height: 640, border: `1px solid ${C.glassEdge}`, opacity: ghost(2)}} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: .22 * ramp(t, 2.6, 1.5), mixBlendMode: 'screen'}}>
        <filter id="v23"><feGaussianBlur stdDeviation="28" /></filter>
        <g filter="url(#v23)" fill={C.violet}><rect x="660" y="160" width="600" height="60" /><rect x="420" y="300" width="60" height="480" /><rect x="1440" y="300" width="60" height="480" /></g>
      </svg>
    </div>
  );
};
