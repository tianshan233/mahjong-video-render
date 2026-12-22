// OpusMax 导演台：机位 / 灯光 / 六幕场景（全部由 t = frame / fps 确定性驱动）
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {DROP1_SEC, BREAK_SEC, DROP2_SEC, ACT6_SEC, OPUS_BEAT_SEC as B} from './opusAudio';
import {PostParams, Tile, clamp01, lerp, sstep, easeOut, easeInOut, expoOut, hash, hashS, MAT} from './engine';
import {MirrorFloor, LightCone, StarDust, OpticalRing, Filament, Glow, darkMetal, metalRing} from './elements';
import type {Audio3} from './OpusMaxCinema';

export const ACT3_SEC = 30.0;
export const ACT_BOUNDS = [0, DROP1_SEC, ACT3_SEC, BREAK_SEC, DROP2_SEC, ACT6_SEC, 86.0];
export function actOf(t: number) {
  for (let i = 5; i >= 0; i--) if (t >= ACT_BOUNDS[i]) return i;
  return 0;
}
const beatPulse = (t: number, anchor: number, decay = 0.16) => {
  const x = (t - anchor) / B;
  if (x < 0) return 0;
  const ph = (x - Math.floor(x)) * B;
  return Math.exp(-ph / decay);
};

/* ------------------------------------------------------------------ */
/* 后期参数时间线                                                        */
/* ------------------------------------------------------------------ */
export function directorPost(t: number, a: Audio3): PostParams {
  const act = actOf(t);
  const since = (s: number) => t - s;
  const hit = (s: number, d = 0.5) => (t >= s && t < s + d ? Math.pow(1 - (t - s) / d, 2.2) : 0);
  const flash = 0.7 * hit(DROP1_SEC, 0.4) + 0.65 * hit(DROP2_SEC, 0.4) + 0.12 * hit(ACT6_SEC, 0.5) + 0.2 * hit(BREAK_SEC, 0.4);
  // 幕间黑场呼吸
  const dip = (s: number, w = 0.22) => Math.max(0, 1 - Math.abs(t - s) / w);
  const fade = Math.max(1 - clamp01(t / 1.4), sstep(84.6, 86.0, t), 0.9 * dip(ACT3_SEC, 0.25), 0.6 * dip(BREAK_SEC - 0.05, 0.18));
  const bloomBase = [0.55, 0.85, 0.7, 0.75, 1.0, 0.7][act];
  return {
    bloom: bloomBase + 0.35 * a.sub * (act === 1 || act === 4 ? 1 : 0.4) + 1.2 * flash,
    bloomRadius: [0.75, 0.55, 0.7, 0.8, 0.6, 0.7][act],
    threshold: [0.82, 0.78, 0.8, 0.75, 0.72, 0.82][act],
    vignette: [0.5, 0.36, 0.42, 0.52, 0.34, 0.42][act],
    grain: 0.015,
    aberr: 0.0009 + 0.004 * flash + (act === 1 ? 0.0012 * a.hi : 0),
    flash: Math.min(0.6, flash * 0.55),
    fade,
    exposure: [1.05, 1.0, 1.0, 0.95, 1.05, 1.0][act] * (1 + 0.04 * a.rms),
  };
}

/* ------------------------------------------------------------------ */
/* 机位                                                                  */
/* ------------------------------------------------------------------ */
type Shot = {pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll?: number};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function shotAt(t: number, a: Audio3): Shot {
  const act = actOf(t);
  if (act === 0) {
    // 低机位贴地滑轨 → 缓慢升至俯瞰
    const p = t / DROP1_SEC;
    const e = easeInOut(sstep(0.0, 1.0, p));
    const rise = sstep(0.62, 1.0, p);
    return {
      pos: V(lerp(-7.5, 2.5, e), lerp(0.55, 6.5, easeInOut(rise)), lerp(9.5, 7.0, e) - 2.0 * rise),
      look: V(lerp(-2.0, 0, e), lerp(-0.2, -0.6, rise), lerp(0, 0.5, rise)),
      fov: lerp(30, 38, rise),
      roll: lerp(-0.04, 0, e),
    };
  }
  if (act === 1) {
    const lt = t - DROP1_SEC, p = lt / (ACT3_SEC - DROP1_SEC);
    const k = expoOut(lt / 0.9);
    const shake = Math.max(0, 1 - lt / 0.6) * 0.12;
    return {
      pos: V(lerp(-10, 9, easeInOut(p)) + hashS(t * 60) * shake, lerp(3.2, 5.0, p) + hashS(t * 60 + 3) * shake + lerp(2.5, 0, k), lerp(11, 8.5, p)),
      look: V(lerp(-3, 3, easeInOut(p)), lerp(0.6, 1.2, p), 0),
      fov: lerp(26, 34, k) + 2.0 * a.sub,
      roll: lerp(0.06, -0.03, p),
    };
  }
  if (act === 2) {
    const lt = t - ACT3_SEC, p = lt / (BREAK_SEC - ACT3_SEC);
    // 三段：揭示三家 → 期望蒸馏 → 天眼闭合
    const s1 = easeInOut(sstep(0, 0.4, p)), s2 = easeInOut(sstep(0.42, 0.55, p)), s3 = easeInOut(sstep(0.82, 1, p));
    const pos = V(lerp(0, 0, s1), lerp(8.5, 4.6, s1), lerp(4.5, 12.5, s1));
    pos.lerp(V(0.0, 1.6, 8.0), s2);
    pos.lerp(V(0, 2.4, 6.4), s3);
    const look = V(0, lerp(-0.4, 1.4, s1), lerp(-2, -1, s1)).lerp(V(0, 1.1, 0), s2).lerp(V(0, 1.4, 0), s3);
    return {pos, look, fov: lerp(lerp(40, 34, s1), 30, s2), roll: 0};
  }
  if (act === 3) {
    const lt = t - BREAK_SEC, p = lt / (DROP2_SEC - BREAK_SEC);
    const ang = lerp(-0.6, 0.5, easeInOut(p));
    const r = lerp(12.5, 10.5, easeInOut(p));
    const build = sstep(0.82, 1, p);
    return {
      pos: V(Math.sin(ang) * r, lerp(6.5, 6.8, easeInOut(p)) + build * 1.0, Math.cos(ang) * r),
      look: V(0, lerp(0, 0.6, p), 0),
      fov: lerp(38, 36, p) - build * 5,
      roll: 0,
    };
  }
  if (act === 4) {
    const lt = t - DROP2_SEC, p = lt / (ACT6_SEC - DROP2_SEC);
    const k = expoOut(lt / 1.1);
    const shake = Math.max(0, 1 - lt / 0.7) * 0.16;
    const ang = lerp(0.6, -0.5, easeInOut(p));
    const r = lerp(12, 8.0, k) - 1.2 * p + 3.5 * sstep(0.52, 0.7, p);
    return {
      pos: V(Math.sin(ang) * r + hashS(t * 50) * shake, lerp(0.4, 1.3, k) + hashS(t * 50 + 7) * shake, Math.cos(ang) * r),
      look: V(0, lerp(2.0, 1.2, sstep(0.52, 0.66, p)), 0),
      fov: lerp(40, 34, k),
      roll: lerp(-0.05, 0, k),
    };
  }
  const lt = t - ACT6_SEC, p = clamp01(lt / (86 - ACT6_SEC));
  const e = easeOut(sstep(0, 0.75, p));
  return {
    pos: V(lerp(-1.6, 0, e), lerp(0.7, 0.55, e), lerp(5.6, 8.4, e)),
    look: V(0, lerp(-0.1, -0.95, e), 0),
    fov: lerp(24, 30, e),
    roll: lerp(0.03, 0, e),
  };
}

const CameraDirector: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const {camera} = useThree();
  React.useLayoutEffect(() => {
    const s = shotAt(t, a);
    const cam = camera as THREE.PerspectiveCamera;
    // 手持呼吸微动（确定性）
    const br = 0.012;
    s.pos.x += Math.sin(t * 0.71) * br + Math.sin(t * 1.93) * br * 0.4;
    s.pos.y += Math.sin(t * 0.53 + 1.0) * br;
    cam.position.copy(s.pos);
    cam.up.set(Math.sin(s.roll ?? 0), Math.cos(s.roll ?? 0), 0);
    cam.lookAt(s.look);
    cam.fov = s.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  });
  return null;
};

/* ------------------------------------------------------------------ */
/* 灯光：钥匙柔光聚光 + 冷暖轮廓 + 极低环境                                  */
/* ------------------------------------------------------------------ */
const Lights: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const act = actOf(t);
  const key = React.useMemo(() => {
    const l = new THREE.SpotLight('#FFE9CC', 220, 40, 0.55, 0.85, 2);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.00012;
    l.shadow.normalBias = 0.02;
    l.shadow.radius = 6;
    l.shadow.camera.near = 2;
    l.shadow.camera.far = 30;
    return l;
  }, []);
  const target = React.useMemo(() => new THREE.Object3D(), []);
  key.target = target;
  const keyPos: [number, number, number][] = [[1.5, 9, 3], [0, 11, 4], [0, 10, 2.5], [0, 10, 0.1], [0, 12, 3], [0.8, 7.5, 4.5]];
  const keyI = [95, 170, 150, 110, 200, 120][act] * (1 + 0.25 * a.sub * (act === 1 || act === 4 ? 1 : 0.3));
  key.position.set(...keyPos[act]);
  key.intensity = keyI;
  key.angle = [0.6, 0.85, 0.7, 0.7, 0.7, 0.55][act];
  target.position.set(0, act === 4 ? 1.8 : 0, 0);
  const rimCool = 2.2 + (act === 3 ? 0.8 : 0);
  const rimWarm = 1.6 + (act === 4 ? 1.0 : 0);
  return (
    <>
      <ambientLight intensity={0.035} color="#8fa6c8" />
      <primitive object={key} />
      <primitive object={target} />
      <directionalLight position={[-8, 3.5, -7]} intensity={rimCool} color="#7FD8FF" />
      <directionalLight position={[8, 4, -6]} intensity={rimWarm} color="#FFC27A" />
      <directionalLight position={[0, 2, 9]} intensity={0.18} color="#FFFFFF" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 牌池数据                                                              */
/* ------------------------------------------------------------------ */
const SUITS = ['m', 'p', 's'];
const ALL34 = [...SUITS.flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => n + s)), 'E', 'S', 'W', 'N', 'P', 'F', 'C'];
const WALL136 = Array.from({length: 136}, (_, i) => ALL34[i % 34]);
// 确定性洗牌
const SHUFFLED = WALL136.map((c, i) => ({c, k: hash(i * 7.31 + 2)})).sort((x, y) => x.k - y.k).map(x => x.c);
const VISIBLE_34 = new Set(Array.from({length: 136}, (_, i) => i).filter(i => hash(i * 3.7 + 11) < 0.25).slice(0, 34));

/* ================================================================== */
/* ACT 1 · 信息迷雾                                                     */
/* ================================================================== */
const Act1: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const p = t / DROP1_SEC;
  const lift = sstep(0.8, 1.0, p);
  const tiles = [] as React.ReactNode[];
  const cols = 17, rows = 8;
  let shown = 0;
  for (let i = 0; i < 136; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const x = (c - (cols - 1) / 2) * 1.16, z = (r - (rows - 1) / 2) * 1.48;
    const visible = VISIBLE_34.has(i);
    const order = visible ? shown++ : 0;
    // 已知牌在 2–12s 依次翻开（踩每半拍）
    const flipT = 2.0 + order * (B * 0.6);
    const f = visible ? easeInOut(clamp01((t - flipT) / 0.55)) : 0;
    const hover = lift * (0.6 + 1.6 * hash(i * 1.9)) + (visible ? 0.0 : 0);
    const wob = lift * 0.25 * Math.sin(t * 2 + i);
    tiles.push(
      <Tile key={i} code={SHUFFLED[i]} position={[x, -0.74 + hover + f * 0.5 * Math.sin(f * Math.PI), z]}
        rotation={[Math.PI / 2 - f * Math.PI + wob * 0.3, 0, wob * 0.2]} glow={visible ? 0.06 * Math.max(0, 1 - Math.abs(t - flipT - 0.4) * 2) : 0} />,
    );
  }
  return (
    <group>
      <group position={[0, 0, 0]} scale={0.62}>{tiles}</group>
      <LightCone position={[0, 9.5, 0.4]} height={11} radius={5.5} intensity={0.9 + 0.5 * a.rms} t={t} />
      <StarDust t={t} count={3500} color="#FFD7A8" intensity={0.55} spread={[26, 9, 22]} size={0.07} swirl={0.6} rise={0.05} position={[0, 3.2, 0]} seed={1.3} />
      <StarDust t={t} count={900} color="#8FD8FF" intensity={0.35} spread={[30, 10, 26]} size={0.05} swirl={0.9} rise={0.02} position={[0, 3, -4]} seed={2.7} />
    </group>
  );
};

/* ================================================================== */
/* ACT 2 · 张量风暴（1012 × 34 特征场 · Conv1d · Mask 坍缩）              */
/* ================================================================== */
const FIELD_COLS = 34, FIELD_ROWS = 46;
const Act2: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const lt = t - DROP1_SEC, p = lt / (ACT3_SEC - DROP1_SEC);
  const n = FIELD_COLS * FIELD_ROWS;
  const bars = React.useMemo(() => {
    const g = new THREE.BoxGeometry(0.15, 1, 0.15).translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying float vY; varying vec3 vC; varying float vH;
        void main(){ vY=position.y; vC=instanceColor; vec4 w=instanceMatrix*vec4(position,1.); vH=instanceMatrix[1][1];
          gl_Position=projectionMatrix*modelViewMatrix*w; }`,
      fragmentShader: `varying float vY; varying vec3 vC; varying float vH;
        void main(){ float g=pow(clamp(vY,1e-4,1.),2.6); float tip=exp(-(1.-vY)*vH*40.);
          gl_FragColor=vec4(vC*(g*.45+tip*2.2),1.); }`,
    });
    const m = new THREE.InstancedMesh(g, mat, n);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    m.frustumCulled = false;
    return m;
  }, [n]);
  const dummy = React.useMemo(() => new THREE.Object3D(), []);
  const col = React.useMemo(() => new THREE.Color(), []);
  // 卷积核扫描行
  const scanRow = ((lt / (B * 0.5)) % FIELD_ROWS);
  const collapse = sstep(9.0, 9.35, lt); // ~24.9s mask 坍缩
  React.useLayoutEffect(() => {
    let k = 0;
    for (let r = 0; r < FIELD_ROWS; r++) {
      for (let c = 0; c < FIELD_COLS; c++, k++) {
        const x = (c - (FIELD_COLS - 1) / 2) * 0.24, z = (r - (FIELD_ROWS - 1) / 2) * 0.24 - 1.5;
        const wave = 0.5 + 0.5 * Math.sin(c * 0.45 + t * 2.2 + Math.sin(r * 0.21 + t * 0.7) * 2.0);
        const feat = Math.pow(hash(c * 13.1 + r * 7.7 + Math.floor(t / B) * 0.0001), 2.2);
        const d = Math.abs(r - scanRow);
        const conv = Math.exp(-d * d * 0.4);
        const intro = sstep(0, 1.2, lt - (Math.abs(c - 16.5) + Math.abs(r - 23)) * 0.02);
        const illegal = (c * 7 + r * 3) % 11 === 0;
        const kill = illegal ? collapse : 0;
        let h = (0.1 + 1.3 * feat * wave + 0.7 * conv + 0.35 * a.sub * wave) * intro;
        h = lerp(h, 0.02, kill);
        dummy.position.set(x, -0.7, z);
        dummy.scale.set(1, Math.max(0.001, h), 1);
        dummy.updateMatrix();
        bars.setMatrixAt(k, dummy.matrix);
        const e = 0.03 + 0.09 * feat * wave + 0.35 * conv * conv;
        if (kill > 0.5) col.setRGB(0.55 * (1 - collapse * 0.3), 0.03, 0.06);
        else col.setRGB(lerp(0.9, 0.35, conv) * e, lerp(0.62, 0.8, conv) * e, lerp(0.3, 1.25, conv) * e);
        bars.setColorAt(k, col);
      }
    }
    bars.instanceMatrix.needsUpdate = true;
    bars.instanceColor!.needsUpdate = true;
  });
  // 手牌悬浮于特征场之上
  const hand = ['1m', '2m', '3m', '4p', '5pr', '6p', '7s', '8s', '9s', 'E', 'E', 'C', 'C', '9p'];
  const hover = 2.3;
  const conv = (
    <group position={[0, -0.7 + 0.02, ((scanRow - (FIELD_ROWS - 1) / 2) * 0.24) - 1.5]}>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[FIELD_COLS * 0.24 + 0.4, 0.75]} />
        <meshBasicMaterial color={new THREE.Color(0.25, 0.6, 1.0)} toneMapped={false} transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
  return (
    <group>
      <primitive object={bars} />
      {conv}
      <group position={[0, hover + 0.15 * Math.sin(t * 1.3), 1.8]} rotation={[-0.32, 0, 0]}>
        {hand.map((c, i) => {
          const x = (i - 6.5) * 1.06;
          const arrive = expoOut(clamp01((lt - 0.15 - i * 0.04) / 0.8));
          const masked = i === 13 && collapse > 0; // 第 14 张：非法动作坍缩
          return (
            <Tile key={i} code={c} scale={0.62} position={[x * 0.62, (1 - arrive) * 6 + (masked ? -collapse * 0.4 : 0), (1 - arrive) * -3]}
              rotation={[0, (1 - arrive) * 1.4, 0]} glow={0.05 + 0.25 * beatPulse(t, DROP1_SEC) * (i % 4 === 0 ? 1 : 0.3)} glowColor={masked ? '#FF4060' : '#9FE6FF'} />
          );
        })}
      </group>
      <LightCone position={[-6, 10, -2]} height={12} radius={3} color="#9FE6FF" intensity={0.6 + 0.8 * a.sub} t={t} rotation={[0, 0, 0.25]} />
      <LightCone position={[6, 10, -2]} height={12} radius={3} color="#FFD9A0" intensity={0.5 + 0.6 * a.sub} t={t} rotation={[0, 0, -0.25]} />
      <StarDust t={t} count={2600} color="#9FE6FF" intensity={0.5 + 0.6 * a.hi} spread={[30, 10, 20]} size={0.06} swirl={1.6} rise={0.4} position={[0, 3.5, -2]} seed={3.9} />
      <StarDust t={t} count={1200} color="#FFD7A8" intensity={0.4} spread={[30, 8, 20]} size={0.06} swirl={1.2} rise={0.2} position={[0, 3.0, -2]} seed={5.1} />
    </group>
  );
};

/* ================================================================== */
/* ACT 3 · 蒙眼天眼老师                                                  */
/* ================================================================== */
const OPP_HANDS = [
  ['2p', '3p', '4p', '6s', '7s', '8s', '3m', '3m', 'W', 'W', 'F', 'F', 'F'],
  ['1s', '1s', '5m', '6m', '7m', '2p', '2p', '4s', '5s', 'N', 'N', 'S', '9p'],
  ['7p', '8p', '9p', '1m', '1m', '1m', '4m', '5m', '6m', 'S', 'S', 'C', '2s'],
];
const Act3: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const lt = t - ACT3_SEC, p = lt / (BREAK_SEC - ACT3_SEC);
  const reveal = (k: number) => easeInOut(clamp01((lt - 1.6 - k * 1.0) / 0.9));
  const eyeOpen = sstep(0.2, 1.4, lt) * (1 - sstep(0.84, 0.97, p));
  const distill = sstep(0.42, 0.52, p);
  const blind = sstep(0.86, 1.0, p);
  const oppIdx = [0, 1, 2];
  const angles = [-0.75, 0, 0.75];
  return (
    <group>
      {/* 天眼：多层光学环 */}
      <group position={[0, 3.6 + 0.1 * Math.sin(t), -1.2]} rotation={[0.25, 0, 0]} scale={0.6 + 0.4 * eyeOpen}>
        <OpticalRing radius={1.6} tube={0.03} spin={t * 0.15} glow={0.45 + 0.9 * eyeOpen} />
        <OpticalRing radius={1.25} tube={0.018} spin={-t * 0.3} glow={0.4 + 1.2 * eyeOpen} ticks={72} tickColor="#9FE6FF" material={darkMetal} rotation={[0.3, 0.2, 0]} />
        <OpticalRing radius={0.95} tube={0.04} spin={t * 0.5} glow={0} rotation={[-0.4, 0.4, 0]} />
        <mesh>
          <sphereGeometry args={[0.38, 64, 32]} />
          <meshPhysicalMaterial color="#0b0f14" metalness={0} roughness={0.02} clearcoat={1} transmission={0} emissive={new THREE.Color('#ffd9a0')} emissiveIntensity={0.1 + 1.1 * eyeOpen * (1 - blind)} />
        </mesh>
        <Glow scale={2.6} intensity={0.38 * eyeOpen * (1 - blind)} color="#FFE1B0" />
      </group>
      <LightCone position={[0, 3.4, -1.2]} height={4.2} radius={4.2} color="#FFE1B0" intensity={0.9 * eyeOpen * (1 - distill * 0.6)} t={t} />
      {/* 三家暗牌：Oracle-L2 揭示 */}
      {oppIdx.map(k => (
        <group key={k} position={[Math.sin(angles[k]) * 5.2, -0.15, -Math.cos(angles[k]) * 5.2 + 2.2]} rotation={[0, -angles[k], 0]}>
          {OPP_HANDS[k].map((c, i) => {
            const r = reveal(k) * (1 - distill * 0.0);
            const stagger = clamp01(r * 1.6 - i * 0.045);
            return (
              <Tile key={i} code={c} scale={0.5} position={[(i - 6) * 0.53, 0, 0]} rotation={[0, Math.PI - stagger * Math.PI, 0]} glow={0.25 * stagger * (1 - stagger)} glowColor="#FFE1B0" />
            );
          })}
        </group>
      ))}
      {/* L3 未来牌山：封锁 */}
      <group position={[0, -0.32, -4.6]}>
        {Array.from({length: 17}, (_, i) => (
          <Tile key={i} code={ALL34[(i * 5) % 34]} scale={0.48} position={[(i - 8) * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]} />
        ))}
        <mesh position={[0, 0.25, 0.3]}>
          <boxGeometry args={[9.2, 0.02, 0.02]} />
          <meshBasicMaterial color={new THREE.Color(2.2, 0.2, 0.3)} toneMapped={false} />
        </mesh>
      </group>
      {/* 期望蒸馏：5m vs 東 */}
      <group position={[0, 0.85, 0.6]} scale={distill}>
        <Tile code="5m" position={[-1.25, 0, 0]} rotation={[0, 0.18, 0]} scale={0.9} glow={0.08} glowColor="#FF6070" />
        <Tile code="E" position={[1.25, 0, 0]} rotation={[0, -0.18, 0]} scale={0.9} glow={0.08 + 0.35 * blind} glowColor="#FFE1B0" />
        <Filament points={[V(-1.25, 0.7, 0.3), V(-1.6, 1.6, 0.6), V(-2.4, 2.1, 0.4)]} color="#FFD28A" intensity={2.2} progress={sstep(0.5, 0.6, p)} radius={0.012} />
        <Filament points={[V(-1.25, -0.7, 0.3), V(-1.6, -1.3, 0.6), V(-2.5, -1.4, 0.4)]} color="#FF4D6A" intensity={2.4} progress={sstep(0.55, 0.65, p)} radius={0.012} />
      </group>
      <StarDust t={t} count={2600} color="#FFE1B0" intensity={0.45 + 0.3 * eyeOpen} spread={[22, 9, 18]} size={0.06} swirl={0.7} rise={-0.05} position={[0, 3, -1]} seed={7.7} />
      <StarDust t={t} count={800} color="#6EE7B7" intensity={0.3} spread={[22, 9, 18]} size={0.05} swirl={0.9} rise={0.05} position={[0, 3, -1]} seed={8.3} />
    </group>
  );
};

/* ================================================================== */
/* ACT 4 · 读牌觉醒（AKASHA v3 BeliefNet 雷达）                          */
/* ================================================================== */
const radarMat = () =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {uTime: {value: 0}, uSweep: {value: 0}, uI: {value: 1}, uPulse: {value: 0}},
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */ `uniform float uTime,uSweep,uI,uPulse; varying vec2 vUv;
      #define PI 3.14159265
      void main(){ vec2 p=(vUv-.5)*2.; float r=length(p); if(r>1.) discard; float a=atan(p.y,p.x);
        float dr6=.5-abs(fract(r*6.)-.5), dr30=.5-abs(fract(r*30.)-.5);
        float rings=(1.-smoothstep(0.,.025,dr6))*.35;
        float fine=(1.-smoothstep(0.,.03,dr30))*.06;
        float da=.5-abs(fract(a/(PI*2.)*36.)-.5);
        float spokes=(1.-smoothstep(0.,.03,da*r*2.))*.1*smoothstep(.15,.3,r);
        float ds=.5-abs(fract((a+PI/6.)/(PI*2./3.))-.5);
        float sect=(1.-smoothstep(0.,.01,ds*r*2.))*.5;
        float d=mod(uSweep-a,PI*2.); float trail=exp(-d*6.)*smoothstep(.05,.2,r);
        float edge=smoothstep(.985,1.,r)*0.;
        float rim=(1.-smoothstep(0.,.012,abs(r-.985)))*0.9;
        float pulse=(1.-smoothstep(0.,.03,abs(r-uPulse)))*(1.-uPulse);
        vec3 cool=vec3(.35,.85,1.0), warm=vec3(1.,.72,.45), red=vec3(1.,.25,.32);
        vec3 c=cool*(rings+fine+spokes+rim)+warm*sect*.4+mix(cool,red,.25)*trail*.45+warm*pulse*.8;
        gl_FragColor=vec4(c*uI*(1.-smoothstep(.9,1.,r)*.3),1.); }`,
  });
const BELIEF_LABELS = [
  {hand: ['4p', '5p', '6p', '2s', '3s', '4s', '7m', '8m', '9m', 'W', 'W', 'N', 'N'], wait: [10, 11]}, // 听牌
  {hand: ['1s', '2s', '3s', '5m', '6m', '1p', '1p', '7p', '9p', 'E', 'E', 'C', 'F'], wait: [7, 8]},
  {hand: ['2m', '3m', '4m', '6s', '6s', '7s', '8s', '9s', '3p', '4p', 'S', 'S', 'S'], wait: [2]},
];
const Act4: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const lt = t - BREAK_SEC, p = lt / (DROP2_SEC - BREAK_SEC);
  const mat = React.useMemo(radarMat, []);
  const appear = sstep(0, 2.5, lt);
  mat.uniforms.uTime.value = t;
  mat.uniforms.uSweep.value = lt * 1.6;
  mat.uniforms.uI.value = 0.55 * appear * (1 + 0.5 * a.sub);
  const bp = ((lt / (B * 2)) % 1);
  mat.uniforms.uPulse.value = bp;
  const build = sstep(0.84, 1.0, p);
  const sweepA = lt * 1.6;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.66} material={mat}>
        <planeGeometry args={[13, 13]} />
      </mesh>
      {BELIEF_LABELS.map((o, k) => {
        const ang = -Math.PI / 2 + (k - 1) * (Math.PI * 2 / 3) + Math.PI; // 下家 / 对家 / 上家
        const R = 4.3;
        const cx = Math.cos(ang) * R, cz = Math.sin(ang) * R;
        // 雷达扫过时信念上涨
        const secA = Math.atan2(cz, cx);
        const dd = (((sweepA - secA) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const ping = Math.exp(-dd * 1.8);
        const confidence = sstep(0.1 + k * 0.08, 0.6 + k * 0.08, p);
        return (
          <group key={k} position={[cx, -0.15 + 0.05 * Math.sin(t * 0.8 + k), cz]} rotation={[0, -ang - Math.PI / 2, 0]}>
            {o.hand.map((c, i) => {
              const isWait = o.wait.includes(i);
              const ghost = confidence * (isWait ? 1 : 0.55 * hash(i * 3.1 + k));
              const tilt = ghost * (isWait ? 1.0 : 0.35);
              return (
                <Tile key={i} code={c} scale={0.46} position={[(i - 6) * 0.49, isWait ? 0.15 * confidence : 0, 0]}
                  rotation={[0, Math.PI * (1 - tilt), 0]} glow={(isWait ? 0.55 : 0.12) * ping * appear + (isWait ? 0.15 * confidence : 0)}
                  glowColor={k === 2 ? '#FF5A6E' : isWait ? '#FFD28A' : '#8FE3FF'} />
              );
            })}
          </group>
        );
      })}
      <group position={[0, 1.6 + 0.08 * Math.sin(t * 0.7), 0]} rotation={[Math.PI / 2, 0, 0]}>
        <OpticalRing radius={2.0} tube={0.012} glow={0.5 + 0.8 * beatPulse(t, BREAK_SEC, 0.3)} spin={-t * 0.2} ticks={144} tickColor="#8FE3FF" material={darkMetal} />
        <OpticalRing radius={0.9 + 0.12 * build} tube={0.02} glow={0.3 + 1.5 * build} spin={t * 0.4} />
      </group>
      <Glow position={[0, 1.6, 0]} scale={1.6 + 4 * build} intensity={0.12 + 0.2 * a.rms + 1.2 * build} color="#9FE6FF" />
      <LightCone position={[0, 10, 0]} height={10.5} radius={3.5} color="#8FE3FF" intensity={0.25 + 0.3 * beatPulse(t, BREAK_SEC, 0.4) + 1.2 * build} t={t} />
      <StarDust t={t} count={2400} color="#8FE3FF" intensity={0.35 + 0.8 * build} spread={[26, 10, 26]} size={0.055} swirl={0.5 + 2 * build} rise={0.03} position={[0, 3, 0]} seed={9.1} />
    </group>
  );
};

/* ================================================================== */
/* ACT 5 · 三核加冕                                                      */
/* ================================================================== */
const Act5: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const lt = t - DROP2_SEC, p = lt / (ACT6_SEC - DROP2_SEC);
  const merge = easeInOut(sstep(0.35, 0.7, p));
  const crown = sstep(0.62, 0.85, p);
  const seeds = [0, 1, 2];
  const burst = expoOut(lt / 1.2);
  return (
    <group>
      {seeds.map(k => {
        const ang = (k / 3) * Math.PI * 2 + lt * 0.9 * (1 - merge) + merge * 0;
        const R = lerp(2.6, 0, merge);
        const y = 2.2 + 0.25 * Math.sin(t * 1.7 + k * 2.1) * (1 - merge);
        const cols = ['#9FE6FF', '#FFD28A', '#6EE7B7'];
        return (
          <group key={k}>
            <Tile code="C" scale={1.05} position={[Math.cos(ang) * R, y, Math.sin(ang) * R]} rotation={[0, 0.35 * Math.sin(lt * 1.1 + k * 2.1) * (1 - merge), 0]}
              glow={0.12 + 0.3 * beatPulse(t, DROP2_SEC)} glowColor={cols[k]} />
            <LightCone position={[Math.cos(ang) * R * 1.4, 11, Math.sin(ang) * R * 1.4]} height={11 - y} radius={1.4} color={cols[k]} intensity={(0.7 + 0.8 * a.sub) * (1 - crown * 0.6)} t={t} />
          </group>
        );
      })}
      <group position={[0, 2.2, 0]}>
        <OpticalRing radius={2.2 * burst} tube={0.03} glow={1.0 + 1.5 * crown} spin={t * 0.3} rotation={[Math.PI / 2 - 0.25, 0, 0]} />
        <OpticalRing radius={1.6 + 0.2 * crown} tube={0.02} glow={0.5 + 1.0 * crown} spin={-t * 0.5} rotation={[Math.PI / 2 + 0.4, 0.3, 0]} tickColor="#9FE6FF" />
        <OpticalRing radius={1.15} tube={0.045} glow={0.4 + 2 * crown} spin={t * 0.8} rotation={[Math.PI / 2, 0, 0]} ticks={60} />
        <Glow scale={3.5 + 5 * crown} intensity={0.5 + 1.8 * crown + 1.5 * Math.max(0, 1 - lt / 0.6)} color="#FFE1B0" />
      </group>
      <StarDust t={t} count={5000} color="#FFD7A8" intensity={0.6 + 0.6 * a.sub} spread={[18 + 14 * burst, 10, 18 + 14 * burst]} size={0.07} swirl={1.8} rise={0.6} position={[0, 3, 0]} seed={11.3} />
      <StarDust t={t} count={1400} color="#9FE6FF" intensity={0.45} spread={[24, 10, 24]} size={0.05} swirl={1.4} rise={0.3} position={[0, 3, 0]} seed={12.9} />
    </group>
  );
};

/* ================================================================== */
/* ACT 6 · 终幕降临                                                      */
/* ================================================================== */
const Act6: React.FC<{t: number; a: Audio3}> = ({t, a}) => {
  const lt = t - ACT6_SEC;
  const hero = ['1m', '5mr', '9m', 'E'];
  return (
    <group>
      {hero.map((c, i) => {
        const land = easeOut(clamp01((lt - 0.1 - i * B * 0.5) / 0.7));
        const x = (i - 1.5) * 1.12;
        return (
          <Tile key={i} code={c} position={[x, -0.7 + 0.67 + (1 - land) * 2.5, 0]} rotation={[-0.06, (i - 1.5) * -0.08, 0]} scale={1}
            glow={0.18 * Math.max(0, 1 - Math.abs(lt - 0.6 - i * B * 0.5) * 2.5)} />
        );
      })}
      <group position={[0, 1.75, -2.6]}>
        <OpticalRing radius={2.4} tube={0.02} glow={0.35 + 0.2 * a.rms} spin={t * 0.05} ticks={180} />
      </group>
      <LightCone position={[0, 8, 0.5]} height={8.6} radius={3.2} color="#FFE6C2" intensity={0.55} t={t} />
      <StarDust t={t} count={1800} color="#FFD7A8" intensity={0.4} spread={[20, 7, 16]} size={0.05} swirl={0.5} rise={0.04} position={[0, 2.6, -2]} seed={13.7} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
export const Director: React.FC<{t: number; audio: Audio3; fps: number; dbg?: string}> = ({t, audio, dbg = ''}) => {
  const act = actOf(t);
  const floorRef = [0.5, 0.35, 0.45, 0.4, 0.4, 0.16][act];
  return (
    <>
      <fogExp2 attach="fog" args={['#030407', act === 3 ? 0.03 : 0.022]} />
      <CameraDirector t={t} a={audio} />
      {!dbg.includes('nolights') && <Lights t={t} a={audio} />}
      {!dbg.includes('nofloor') && <MirrorFloor y={-0.7} strength={floorRef} radius={act === 1 ? 18 : 13} />}
      {act === 0 && <Act1 t={t} a={audio} />}
      {act === 1 && <Act2 t={t} a={audio} />}
      {act === 2 && <Act3 t={t} a={audio} />}
      {act === 3 && <Act4 t={t} a={audio} />}
      {act === 4 && <Act5 t={t} a={audio} />}
      {act === 5 && <Act6 t={t} a={audio} />}
    </>
  );
};
export {MAT, metalRing};
