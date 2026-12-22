// OpusMax 主合成：确定性帧驱动 + 暗棚 + 后期 + 六幕
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {getInputProps, AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {sampleAudio} from './opusAudio';
import {CinemaRenderer, DarkStudio, PostParams, preloadOpusTextures} from './engine';
import {Director, directorPost} from './director';
import {Typography} from './typography';
import {requestFrameGate} from './frameGate';

export type Audio3 = {rms: number; sub: number; hi: number};

const ShadowSetup: React.FC = () => {
  const {gl} = useThree();
  React.useLayoutEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.outputColorSpace = THREE.SRGBColorSpace;
  }, [gl]);
  return null;
};

export const OpusMaxCinema: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const [ready, setReady] = React.useState(false);
  const [handle] = React.useState(() => delayRender('OpusMax textures'));
  React.useLayoutEffect(() => {
    let live = true;
    preloadOpusTextures()
      .then(() => {
        if (live) setReady(true);
        continueRender(handle);
      })
      .catch(cancelRender);
    return () => {
      live = false;
    };
  }, [handle]);
  const t = frame / fps;
  const audio = sampleAudio(frame, fps);
  const dbg = String((getInputProps() as {dbg?: string}).dbg ?? '');
  const post0: PostParams = directorPost(t, audio);
  const post: PostParams = dbg.includes('nobloom') ? {...post0, bloom: 0} : post0;
  // 每帧在父组件 layout 阶段登记闸门，R3F 子树 composer.render 完成后放行
  React.useLayoutEffect(() => {
    if (ready) requestFrameGate(frame);
  }, [frame, ready]);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {ready && (
        <ThreeCanvas
          width={width}
          height={height}
          dpr={1}
          frameloop="never"
          shadows
          gl={{antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true, alpha: false}}
          camera={{fov: 32, near: 0.05, far: 300, position: [0, 1.5, 9]}}
        >
          <ShadowSetup />
          <DarkStudio intensity={1} />
          <color attach="background" args={['#020306']} />
          <Director t={t} audio={audio} fps={fps} dbg={dbg} />
          <CinemaRenderer t={t} frame={frame} post={post} />
        </ThreeCanvas>
      )}
      <Typography t={t} audio={audio} width={width} height={height} />
      <Audio src={staticFile('opus_score_24bit_48k.wav')} />
    </AbsoluteFill>
  );
};
