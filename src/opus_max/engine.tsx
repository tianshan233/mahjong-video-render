// OpusMax · 暗棚 HDRI / PBR 牌 / 后期合成 / 确定性渲染核心
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {markFrameRendered} from './frameGate';

/* ------------------------------------------------------------------ */
/* 确定性工具                                                           */
/* ------------------------------------------------------------------ */
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a || 1e-6));
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)));
export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
export const hashS = (n: number) => hash(n) * 2 - 1;

/* ------------------------------------------------------------------ */
/* 贴图                                                                 */
/* ------------------------------------------------------------------ */
export type TileMaps = {map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture};
const TEX = new Map<string, TileMaps>();
let loading: Promise<void> | undefined;
export const ALL_CODES = [
  ...['m', 'p', 's'].flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => n + s)),
  'E', 'S', 'W', 'N', 'P', 'F', 'C', '5mr', '5pr', '5sr',
];
export function preloadOpusTextures(renderer?: THREE.WebGLRenderer) {
  if (!loading) {
    const loader = new THREE.TextureLoader();
    const aniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
    const ld = async (f: string, cs: THREE.ColorSpace) => {
      const t = await loader.loadAsync(staticFile('tiles_opus/' + f + '.png'));
      t.colorSpace = cs;
      t.anisotropy = Math.min(16, aniso);
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    };
    loading = Promise.all(
      ALL_CODES.map(async c => {
        const [map, normalMap, roughnessMap, aoMap] = await Promise.all([
          ld(c + '_color', THREE.SRGBColorSpace),
          ld(c + '_normal', THREE.NoColorSpace),
          ld(c + '_rough', THREE.NoColorSpace),
          ld(c + '_ao', THREE.NoColorSpace),
        ]);
        TEX.set(c, {map, normalMap, roughnessMap, aoMap});
      }),
    ).then(() => undefined);
  }
  return loading;
}
export function tileTex(code: string) {
  const m = TEX.get(code);
  if (!m) throw new Error('OpusMax missing tile ' + code);
  return m;
}

/* ------------------------------------------------------------------ */
/* 麻将牌：象牙瓷面 + 翡翠亚克力背壳 + 金腰线                              */
/* ------------------------------------------------------------------ */
export const TILE_W = 1, TILE_H = 1.34, TILE_D = 0.78;
const geoFront = new RoundedBoxGeometry(TILE_W, TILE_H, TILE_D * 0.62, 6, 0.09);
const geoBack = new RoundedBoxGeometry(TILE_W * 0.994, TILE_H * 0.994, TILE_D * 0.42, 6, 0.088);
// 牌面：平面 + 第二套 UV 供 aoMap
const geoFace = (() => {
  const w = 0.9, h = TILE_H * 0.91, r = 0.07;
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI, false);
  const g = new THREE.ShapeGeometry(s, 24);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  g.setAttribute('uv1', uv.clone());
  g.computeVertexNormals();
  g.computeTangents?.();
  return g;
})();
const geoSeam = new RoundedBoxGeometry(TILE_W * 1.004, TILE_H * 1.004, 0.012, 4, 0.09);

export const MAT = {
  ivory: new THREE.MeshPhysicalMaterial({
    color: '#F3EBDA', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#FFE9C7'),
    ior: 1.5, specularIntensity: 0.9, thickness: 0.4, attenuationColor: new THREE.Color('#E8C79A'), attenuationDistance: 1.2,
  }),
  jade: new THREE.MeshPhysicalMaterial({
    color: '#0B5E45', roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
    sheen: 0.5, sheenColor: new THREE.Color('#5EEAD4'), sheenRoughness: 0.4, ior: 1.6,
    specularIntensity: 1, emissive: new THREE.Color('#062b20'), emissiveIntensity: 0.35,
  }),
  gold: new THREE.MeshPhysicalMaterial({color: '#C9A15B', metalness: 1, roughness: 0.22, clearcoat: 0.4}),
};
const faceMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
export function faceMaterial(code: string) {
  let m = faceMatCache.get(code);
  if (!m) {
    const t = tileTex(code);
    m = new THREE.MeshPhysicalMaterial({
      ...t, normalScale: new THREE.Vector2(1.6, 1.6), aoMapIntensity: 1.0,
      roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.045,
      clearcoatNormalMap: t.normalMap, clearcoatNormalScale: new THREE.Vector2(0.9, 0.9),
      sheen: 0.25, sheenColor: new THREE.Color('#FFE6C0'), specularIntensity: 1,
    });
    faceMatCache.set(code, m);
  }
  return m;
}

type TileProps = {
  code: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  glow?: number; // 牌面自发光（用于 Bloom 能量高光）
  glowColor?: string;
  shadow?: boolean;
  hidden?: boolean; // 背面朝上
};
export const Tile: React.FC<TileProps> = ({code, position, rotation, scale = 1, glow = 0, glowColor = '#FFD9A0', shadow = true}) => {
  const fm = faceMaterial(code);
  const glowMat = React.useMemo(
    () => new THREE.MeshBasicMaterial({color: glowColor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}),
    [glowColor],
  );
  glowMat.opacity = clamp01(glow);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geoBack} material={MAT.jade} position-z={-TILE_D * 0.21} castShadow={shadow} receiveShadow={shadow} />
      <mesh geometry={geoSeam} material={MAT.gold} position-z={0} castShadow={false} />
      <mesh geometry={geoFront} material={MAT.ivory} position-z={TILE_D * 0.19} castShadow={shadow} receiveShadow={shadow} />
      <mesh geometry={geoFace} material={fm} position-z={TILE_D * 0.5 + 0.0015} receiveShadow={shadow} />
      {glow > 0.001 && <mesh geometry={geoFace} material={glowMat} position-z={TILE_D * 0.5 + 0.004} scale={1.04} />}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 暗棚程序化 HDRI：黑棚 + 暖白顶灯带 + 冷青侧灯带 + 琥珀背灯                  */
/* ------------------------------------------------------------------ */
function buildStudioScene() {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(30, 48, 24),
    new THREE.MeshBasicMaterial({color: new THREE.Color(0.006, 0.007, 0.01), side: THREE.BackSide}),
  );
  scene.add(room);
  const strip = (w: number, h: number, color: THREE.Color, intensity: number, pos: THREE.Vector3, look: THREE.Vector3) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: color.clone().multiplyScalar(intensity), side: THREE.DoubleSide}));
    m.position.copy(pos);
    m.lookAt(look);
    scene.add(m);
  };
  const O = new THREE.Vector3();
  strip(16, 2.2, new THREE.Color('#FFF1DC'), 9, new THREE.Vector3(0, 14, 4), O); // 顶部大柔光箱（暖白）
  strip(1.2, 14, new THREE.Color('#9AE6FF'), 6, new THREE.Vector3(-14, 2, -3), O); // 左侧冷青灯带
  strip(1.0, 12, new THREE.Color('#FFD7A0'), 5, new THREE.Vector3(13, 3, -6), O); // 右后暖金轮廓
  strip(10, 0.6, new THREE.Color('#FFFFFF'), 3, new THREE.Vector3(0, -2, 14), O); // 前方低位细条（产生牌面高光线）
  return scene;
}

export const DarkStudio: React.FC<{intensity?: number}> = ({intensity = 1}) => {
  const {gl, scene} = useThree();
  React.useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = buildStudioScene();
    const rt = pm.fromScene(s, 0.02);
    scene.environment = rt.texture;
    pm.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene]);
  scene.environmentIntensity = intensity;
  return null;
};

/* ------------------------------------------------------------------ */
/* 电影调色 / 暗角 / 颗粒 / 色差 着色器（在 OutputPass 之后 sRGB 空间）       */
/* ------------------------------------------------------------------ */
const GradeShader = {
  uniforms: {
    tDiffuse: {value: null as THREE.Texture | null},
    uTime: {value: 0},
    uVignette: {value: 0.32},
    uGrain: {value: 0.015},
    uAberr: {value: 0.0012},
    uLift: {value: new THREE.Vector3(0.006, 0.010, 0.016)},
    uGain: {value: new THREE.Vector3(1.03, 1.0, 0.97)},
    uFlash: {value: 0},
    uFade: {value: 0},
    uAspect: {value: 16 / 9},
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime,uVignette,uGrain,uAberr,uFlash,uFade,uAspect;
    uniform vec3 uLift,uGain; varying vec2 vUv;
    float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
    void main(){
      vec2 c=vUv-.5; float r2=dot(c*vec2(uAspect,1.),c*vec2(uAspect,1.));
      vec2 off=c*uAberr*(1.+r2*2.);
      vec3 col=vec3(texture2D(tDiffuse,vUv+off).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv-off).b);
      // 分离色调：暗部青蓝、高光暖金
      float l=dot(col,vec3(.2126,.7152,.0722));
      col=mix(col, col*vec3(.92,1.0,1.08), (1.-smoothstep(.0,.45,l))*.55);
      col=mix(col, col*vec3(1.06,1.0,.92), smoothstep(.55,1.,l)*.5);
      col=col*uGain+uLift*(1.-col);
      // 暗角
      float v=1.-smoothstep(.25,1.25,length(c*vec2(1.,.85))*1.35);
      col*=mix(1.-uVignette,1.,v);
      // 胶片颗粒（帧确定性）
      float g=h(vUv*vec2(1920.,1080.)+fract(uTime*7.31)*vec2(97.,131.))-.5;
      col+=g*uGrain*(1.-l*.6);
      col=mix(col,vec3(1.,.97,.92),uFlash);
      col*=1.-uFade;
      gl_FragColor=vec4(col,1.);
    }`,
};

const SanitizeShader = {
  uniforms: {tDiffuse: {value: null as THREE.Texture | null}},
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      if(!(c.r==c.r)||!(c.g==c.g)||!(c.b==c.b)||c.r>6e4||c.g>6e4||c.b>6e4) c=vec3(0.);
      c=max(c,vec3(0.)); c=min(c,vec3(48.)); gl_FragColor=vec4(c,1.); }`,
};

export type PostParams = {bloom: number; bloomRadius?: number; threshold?: number; vignette?: number; grain?: number; aberr?: number; flash?: number; fade?: number; exposure?: number};

/** 手动驱动的渲染器：关闭 R3F 自动帧循环，在 layout effect 里同步 composer.render */
export const CinemaRenderer: React.FC<{t: number; frame: number; post: PostParams; children?: React.ReactNode}> = ({t, frame, post}) => {
  const {gl, scene, camera, size, set} = useThree();
  const composer = React.useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
    const c = new EffectComposer(gl, rt);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    // NaN/Inf 清洗 + HDR 限幅：防止单个坏像素被 Bloom 扩散成黑块
    c.addPass(new ShaderPass(SanitizeShader));
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.6, 0.6, 0.85);
    c.addPass(bloom);
    c.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    c.addPass(grade);
    return {c, bloom, grade};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, size.width, size.height]);
  React.useLayoutEffect(() => {
    set({frameloop: 'never'});
  }, [set]);
  React.useLayoutEffect(() => () => composer.c.dispose(), [composer]);
  React.useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = post.exposure ?? 1.0;
    composer.bloom.strength = post.bloom;
    composer.bloom.radius = post.bloomRadius ?? 0.55;
    composer.bloom.threshold = post.threshold ?? 0.9;
    const u = composer.grade.uniforms;
    u.uTime.value = t;
    u.uVignette.value = post.vignette ?? 0.34;
    u.uGrain.value = post.grain ?? 0.015;
    u.uAberr.value = post.aberr ?? 0.0012;
    u.uFlash.value = post.flash ?? 0;
    u.uFade.value = post.fade ?? 0;
    u.uAspect.value = size.width / size.height;
    camera.updateMatrixWorld();
    composer.c.render();
    markFrameRendered(frame);
  });
  return null;
};
