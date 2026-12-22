import React from "react";
import { Composition } from "remotion";
import { BirthOfMahjongAI } from "./BirthOfMahjongAI";
import { OpusMaxCinema } from "./opus_max/OpusMaxCinema";
import { Draft } from "./draft/Draft";
import { TIMELINE, shotDur } from "./draft/kit";
import { Bake } from "./draft/bake/Bake";
import { VIDEO_DURATION_SEC, VIDEO_FPS, VIDEO_TOTAL_FRAMES } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* 1080p 60FPS 快速验收版 */}
      <Composition
        id="BirthOfMahjongAI"
        component={BirthOfMahjongAI}
        width={1920}
        height={1080}
        fps={VIDEO_FPS}
        durationInFrames={VIDEO_TOTAL_FRAMES}
      />
      {/* 4K 120FPS B站终极发布版（预留一键切换） */}
      <Composition
        id="BirthOfMahjongAI4K120"
        component={BirthOfMahjongAI}
        width={3840}
        height={2160}
        fps={120}
        durationInFrames={Math.round(VIDEO_DURATION_SEC * 120)}
      />
      {/* OpusMax · 暗棚 PBR 电影版 */}
      <Composition id="OpusMaxCinema" component={OpusMaxCinema} width={1920} height={1080} fps={60} durationInFrames={5160} />
      <Composition id="OpusMaxCinema4K120" component={OpusMaxCinema} width={3840} height={2160} fps={120} durationInFrames={10320} />
      {/* 草稿 v1（分镜 v5.1，30fps）：A = TTS 旁白，B = 字幕 + 滴滴 */}
      <Composition id="DraftA" component={Draft} defaultProps={{version: 'A' as const}} width={1920} height={1080} fps={30} durationInFrames={TIMELINE.total_frames} />
      <Composition id="DraftB" component={Draft} defaultProps={{version: 'B' as const}} width={1920} height={1080} fps={30} durationInFrames={TIMELINE.total_frames} />
      <Composition id="BakeS05" component={Bake} defaultProps={{who: 'codex'}} width={1920} height={1080} fps={30} durationInFrames={Math.round(shotDur('S05') * 30)} />
    </>
  );
};
