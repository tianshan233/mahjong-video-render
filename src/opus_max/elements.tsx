// OpusMax · 场景通用元件：镜面黑漆地台 / 体积光锥 / Curl 星尘 / 光学环 / 能量丝
import React from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

/* 黑漆镜面地台：模糊反射 + 菲涅尔 + 径向衰减 */
const FloorShader = {
  name: 'OpusFloor',
  uniforms: {
    color: {value: null as unknown as THREE.Color},
    tDiffuse: {value: null as THREE.Texture | null},
    textureMatrix: {value: null as unknown as THREE.Matrix4},
    uStrength: {value: 0.42},
    uRadius: {value: 14},
    uTint: {value: new THREE.Color('#0a0d12')},
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vUv=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float uStrength,uRadius; uniform vec3 uTint;
    varying vec4 vUv; varying vec3 vW;
    #include <logdepthbuf_pars_fragment>
    float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      #include <logdepthbuf_fragment>
      vec2 uv=vUv.xy/vUv.w; vec3 acc=vec3(0.); float tw=0.;
      // 12-tap 泊松模糊，模拟微粗糙漆面
      for(int i=0;i<12;i++){
        float a=float(i)*2.39996; float r=sqrt(float(i)+.5)/3.5;
        vec2 o=vec2(cos(a),sin(a))*r*0.0065;
        float w=1.-r*.6; acc+=texture2D(tDiffuse,uv+o).rgb*w; tw+=w;
      }
      vec3 refl=acc/tw;
      float d=length(vW.xz); float fall=1.-smoothstep(uRadius*.35,uRadius,d);
      // 拉丝细纹
      float brush=.92+.08*hs(floor(vW.xz*vec2(220.,6.)));
      vec3 col=uTint*(.6+.4*fall)+refl*uStrength*fall*brush;
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export const MirrorFloor: React.FC<{y?: number; strength?: number; radius?: number; size?: number}> = ({y = -0.7, strength = 0.42, radius = 14, size = 80}) => {
  const mesh = React.useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(size, size), {
      textureWidth: 1024, textureHeight: 576, clipBias: 0.003, color: new THREE.Color('#ffffff'), shader: FloorShader, multisample: 4,
    });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, [size]);
  React.useLayoutEffect(() => () => {
    (mesh as unknown as {dispose: () => void}).dispose();
  }, [mesh]);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uStrength.value = strength;
  u.uRadius.value = radius;
  mesh.position.y = y;
  return <primitive object={mesh} />;
};

/* 体积光锥：顶点/片元衰减 + 噪声尘埃 */
const coneMatProto = () =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {uColor: {value: new THREE.Color('#FFE2B0')}, uI: {value: 1}, uTime: {value: 0}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;
      void main(){ vY=uv.y; vP=position; vec4 w=modelViewMatrix*vec4(position,1.); vV=normalize(-w.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; uniform float uI,uTime; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;
      float n3(vec3 p){ return sin(p.x*1.7+uTime*.3)*sin(p.y*1.3-uTime*.2)*sin(p.z*1.9+uTime*.25); }
      void main(){ float f=pow(max(abs(dot(normalize(vN),normalize(vV))),1e-4),1.8);
        float along=pow(max(vY,1e-4),1.6)*(1.-smoothstep(.96,1.,vY))*smoothstep(0.,.04,vY);
        float dust=.75+.25*n3(vP*2.2);
        gl_FragColor=vec4(uColor*uI*f*along*dust*.22,1.); }`,
  });
export const LightCone: React.FC<{position: [number, number, number]; height?: number; radius?: number; color?: string; intensity?: number; t: number; rotation?: [number, number, number]}> = ({
  position, height = 10, radius = 2.6, color = '#FFE2B0', intensity = 1, t, rotation,
}) => {
  const mat = React.useMemo(coneMatProto, []);
  const geo = React.useMemo(() => new THREE.CylinderGeometry(0.12, radius, height, 64, 1, true).translate(0, -height / 2, 0), [height, radius]);
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uI.value = intensity;
  mat.uniforms.uTime.value = t;
  return <mesh geometry={geo} material={mat} position={position} rotation={rotation} renderOrder={10} />;
};

/* Curl 星尘：GPU 端确定性流场，圆形高斯软点，绝无方块 */
const dustVS = /* glsl */ `
  uniform float uTime,uSize,uSwirl,uRise,uPx; uniform vec3 uSpread; attribute vec4 seed; varying float vA; varying float vTw;
  vec3 flow(vec3 p,float t){
    return vec3(sin(p.y*.55+t*.21)+sin(p.z*.31-t*.13), sin(p.z*.47+t*.17)*.6+cos(p.x*.29+t*.11)*.6, cos(p.x*.43-t*.19)+sin(p.y*.37+t*.15));
  }
  void main(){
    vec3 p=(seed.xyz-.5)*uSpread;
    float t=uTime*(.6+seed.w*.8);
    for(int i=0;i<3;i++){ p+=flow(p*.6+float(i)*3.1,t)*.45*uSwirl; }
    p.y=mod(p.y+uRise*uTime*(.4+seed.w)+uSpread.y*.5, uSpread.y)-uSpread.y*.5;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float fw=fract(seed.w*91.7); float s=uSize*(.35+1.3*fw*fw*fw);
    gl_PointSize=clamp(s*uPx/ -mv.z,1.,64.);
    vTw=.55+.45*sin(uTime*(1.5+seed.x*3.)+seed.z*40.);
    vA=(1.-smoothstep(6.,60.,-mv.z))*smoothstep(.2,1.2,-mv.z);
  }`;
const dustFS = /* glsl */ `uniform vec3 uColor; uniform float uI; varying float vA; varying float vTw;
  void main(){ vec2 c=gl_PointCoord-.5; float d=dot(c,c); float a=exp(-d*22.)+exp(-d*90.)*.8; if(a<.01) discard;
    gl_FragColor=vec4(uColor*uI*a*vA*vTw,1.); }`;
export const StarDust: React.FC<{count?: number; t: number; color?: string; intensity?: number; spread?: [number, number, number]; size?: number; swirl?: number; rise?: number; position?: [number, number, number]; seed?: number}> = ({
  count = 4000, t, color = '#FFD9A0', intensity = 1, spread = [24, 12, 24], size = 0.09, swirl = 1, rise = 0.15, position, seed = 1,
}) => {
  const geo = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) {
      const x = Math.sin((i + 1) * 12.9898 * seed + 78.233) * 43758.5453;
      a[i] = x - Math.floor(x);
    }
    g.setAttribute('seed', new THREE.BufferAttribute(a, 4));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    return g;
  }, [count, seed]);
  const mat = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: {uTime: {value: 0}, uSize: {value: 0.1}, uSpread: {value: new THREE.Vector3()}, uSwirl: {value: 1}, uRise: {value: 0}, uPx: {value: 1080}, uColor: {value: new THREE.Color()}, uI: {value: 1}},
        vertexShader: dustVS, fragmentShader: dustFS,
      }),
    [],
  );
  const u = mat.uniforms;
  u.uTime.value = t; u.uSize.value = size; u.uSpread.value.set(...spread); u.uSwirl.value = swirl; u.uRise.value = rise;
  u.uColor.value.set(color); u.uI.value = intensity;
  return <points geometry={geo} material={mat} position={position} frustumCulled={false} renderOrder={20} />;
};

/* 光学环：拉丝金属 + 发光刻度 */
const tickMat = new THREE.MeshBasicMaterial({color: '#FFE7B8', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
export const metalRing = new THREE.MeshPhysicalMaterial({color: '#B9A27A', metalness: 1, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.1});
export const darkMetal = new THREE.MeshPhysicalMaterial({color: '#20242c', metalness: 1, roughness: 0.32, clearcoat: 0.5});
export const OpticalRing: React.FC<{radius: number; tube?: number; ticks?: number; tickColor?: string; glow?: number; rotation?: [number, number, number]; position?: [number, number, number]; spin?: number; material?: THREE.Material}> = ({
  radius, tube = 0.025, ticks = 120, tickColor = '#FFE7B8', glow = 1, rotation, position, spin = 0, material = metalRing,
}) => {
  const torus = React.useMemo(() => new THREE.TorusGeometry(radius, tube, 16, 220), [radius, tube]);
  const tickGeo = React.useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const base = new THREE.PlaneGeometry(0.012, 1);
    const pos: number[] = [];
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      const len = i % 10 === 0 ? 0.16 : i % 5 === 0 ? 0.1 : 0.05;
      const r0 = radius + tube * 2.5, r1 = r0 + len;
      const c = Math.cos(a), s = Math.sin(a), w = 0.006 + (i % 10 === 0 ? 0.006 : 0);
      const px = -s * w, py = c * w;
      pos.push(c * r0 - px, s * r0 - py, 0, c * r1 - px, s * r1 - py, 0, c * r1 + px, s * r1 + py, 0, c * r0 - px, s * r0 - py, 0, c * r1 + px, s * r1 + py, 0, c * r0 + px, s * r0 + py, 0);
    }
    base.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    parts.length = 0;
    return g;
  }, [radius, tube, ticks]);
  const tm = React.useMemo(() => tickMat.clone(), []);
  tm.color.set(tickColor).multiplyScalar(glow);
  tm.side = THREE.DoubleSide;
  return (
    <group position={position} rotation={rotation}>
      <group rotation-z={spin}>
        <mesh geometry={torus} material={material} />
        {glow > 0.001 && <mesh geometry={tickGeo} material={tm} />}
      </group>
    </group>
  );
};

/* 发光细丝（CatmullRom 管，替代廉价粒子方块） */
export const Filament: React.FC<{points: THREE.Vector3[]; radius?: number; color?: string; intensity?: number; progress?: number}> = ({points, radius = 0.01, color = '#9AE6FF', intensity = 2, progress = 1}) => {
  const geo = React.useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 160, radius, 6, false), [points, radius]);
  const mat = React.useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}), []);
  mat.color.set(color).multiplyScalar(intensity);
  const idx = geo.index!;
  geo.setDrawRange(0, Math.floor((idx.count / 6) * Math.max(0, Math.min(1, progress))) * 6);
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
};

export const Glow: React.FC<{position?: [number, number, number]; scale?: number; color?: string; intensity?: number}> = ({position, scale = 1, color = '#FFD9A0', intensity = 1}) => {
  const mat = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: {uC: {value: new THREE.Color()}, uI: {value: 1}},
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.)); }`,
        fragmentShader: `uniform vec3 uC; uniform float uI; varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; float a=exp(-d*d*5.)*.6+exp(-d*d*40.); gl_FragColor=vec4(uC*uI*a,1.); }`,
      }),
    [],
  );
  mat.uniforms.uC.value.set(color);
  mat.uniforms.uI.value = intensity;
  return (
    <mesh position={position} scale={scale} material={mat} renderOrder={30}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
};
