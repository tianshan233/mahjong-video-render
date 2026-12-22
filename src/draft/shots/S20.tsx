// S20 留白：几巡快进（12fps 抽帧）→ 下家自摸 → 镜头停在对家盖着的牌上 2s，不加任何标注
import React from 'react';
import {Seq} from './_real';
import {win, shotDur} from '../kit';
export const S20: React.FC<{t: number; frame: number}> = ({t}) => {
  const D = shotDur('S20');
  const tt = t < 4.4 ? Math.floor(t * 12) / 12 : t; // 快进段 12fps 抽帧质感
  return <div style={{position: 'absolute', inset: 0, opacity: win(t, -1, D, .4, .5)}}><Seq dir="draft_real/S20" prefix="REAL_S20_" t={tt} n={421} /></div>;
};
