import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {preloadLuxuryTileTextures} from './tiles';
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { sampleAudio } from "./audioEnvelope";
import { clamp01 } from "./math";
import { ACTS, PALETTE } from "./timeline";
import { CameraRig } from "./camera/CameraRig";
import { CinematicOverlay } from "./components/CinematicOverlay";
import { Act1_FogAndAwakening } from "./scenes/Act1_FogAndAwakening";
import { Act2_TensorConvStorm } from "./scenes/Act2_TensorConvStorm";
import { Act3_OracleDistillation } from "./scenes/Act3_OracleDistillation";
import { Act4_AkashaBeliefRadar } from "./scenes/Act4_AkashaBeliefRadar";
import { Act5_TriCoreCrowning } from "./scenes/Act5_TriCoreCrowning";
import { Act6_RustHudDescent } from "./scenes/Act6_RustHudDescent";

const StudioEnvironment: React.FC = () => {
  const {gl,scene}=useThree();
  React.useLayoutEffect(()=>{
    const previous=scene.environment, intensity=scene.environmentIntensity;
    const room=new RoomEnvironment();
    const pmrem=new THREE.PMREMGenerator(gl);
    const target=pmrem.fromScene(room);
    scene.environment=target.texture;
    scene.environmentIntensity=.72;
    room.dispose();
    pmrem.dispose();
    return ()=>{
      scene.environment=previous;
      scene.environmentIntensity=intensity;
      target.dispose();
    };
  },[gl,scene]);
  return null;
};

function computeActTiming(actIndex: number, t: number) {
  const act = ACTS[actIndex];
  const isLast = actIndex === ACTS.length - 1;
  const active = isLast ? t >= act.startSec : t >= act.startSec && t < act.endSec;
  const duration = Math.max(0.001, act.endSec - act.startSec);
  const localT = Math.max(0, t - act.startSec);
  const progress = clamp01(localT / duration);
  return { active, localT, progress };
}

export const BirthOfMahjongAI: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const [ready,setReady]=React.useState(false);
  React.useLayoutEffect(()=>{
    if(ready) return;
    const handle=delayRender('Loading luxury mahjong textures');
    let live=true;
    preloadLuxuryTileTextures().then(()=>{
      if(live) setReady(true);
    }).catch(cancelRender);
    return ()=>{ live=false; continueRender(handle); };
  },[ready]);
  if(!ready) return null;
  const t = frame / fps;
  const audio = sampleAudio(frame, fps);

  const a1 = computeActTiming(0, t);
  const a2 = computeActTiming(1, t);
  const a3 = computeActTiming(2, t);
  const a4 = computeActTiming(3, t);
  const a5 = computeActTiming(4, t);
  const a6 = computeActTiming(5, t);

  // 开场 0.6s 电影淡入与结尾 0.8s 沉稳淡出
  const fadeIn = clamp01(t / 0.6);
  const fadeOut = clamp01((ACTS[ACTS.length - 1].endSec - t) / 0.8);
  const masterBlackoutOpacity = 1 - Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bgDeep, overflow: "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
        }}
        camera={{ fov: 48, near: 0.1, far: 220, position: [0, 3.2, 11] }}
      >
        <StudioEnvironment />
        <color attach="background" args={[PALETTE.bgDeep]} />
        <fogExp2 attach="fog" args={[PALETTE.bgDeep, 0.015]} />

        {/* 电影级三点光 + 音频响应暖金顶光 */}
        <ambientLight intensity={0.48} color="#cbd5e1" />
        <directionalLight position={[10, 16, 12]} intensity={1.9} color="#fff7ed" />
        <directionalLight position={[-12, 6, -8]} intensity={1.1} color={PALETTE.cyan} />
        <pointLight
          position={[0, 5.5, 4.5]}
          intensity={1.15 + audio.sub * 1.45}
          distance={45}
          decay={1.6}
          color={PALETTE.gold}
        />

        <CameraRig t={t} audio={audio} />

        <Act1_FogAndAwakening active={a1.active} t={t} localT={a1.localT} progress={a1.progress} audio={audio} />
        <Act2_TensorConvStorm active={a2.active} t={t} localT={a2.localT} progress={a2.progress} audio={audio} />
        <Act3_OracleDistillation active={a3.active} t={t} localT={a3.localT} progress={a3.progress} audio={audio} />
        <Act4_AkashaBeliefRadar active={a4.active} t={t} localT={a4.localT} progress={a4.progress} audio={audio} />
        <Act5_TriCoreCrowning active={a5.active} t={t} localT={a5.localT} progress={a5.progress} audio={audio} />
        <Act6_RustHudDescent active={a6.active} t={t} localT={a6.localT} progress={a6.progress} audio={audio} />
      </ThreeCanvas>

      <CinematicOverlay frame={frame} fps={fps} t={t} audio={audio} />

      {masterBlackoutOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            backgroundColor: "#000000",
            opacity: masterBlackoutOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      <Audio src={staticFile("bgm_master_24bit_48k.wav")} />
    </AbsoluteFill>
  );
};
