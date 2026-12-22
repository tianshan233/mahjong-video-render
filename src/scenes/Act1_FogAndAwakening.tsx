import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { clamp01, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutExpo, seededRandom, seededSigned } from '../math';
import { PALETTE } from '../timeline';
import {LuxuryMahjongTile} from '../components/LuxuryMahjongTile';

export interface ActSceneProps {
  active: boolean;
  t: number;
  localT: number;
  progress: number;
  audio: { rms: number; sub: number; hi: number };
}

// 手牌配置：14 张
const HAND_TILES = ['1m', '2m', '3m', '4p', '5p', '6p', '2s', '3s', '4s', '5mr', '7p', '8p', 'E', 'E'];

// 深空网格 Shader
const DeepSpaceGridShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uRMS;
    uniform vec3 uColorPrimary;
    uniform vec3 uColorSecondary;
    
    varying vec2 vUv;
    varying vec3 vWorldPos;
    
    void main() {
      // 坐标网格
      vec2 grid = abs(fract(vUv * 24.0 - 0.5) - 0.5) / fwidth(vUv * 24.0);
      float gridLine = min(grid.x, grid.y);
      float gridMask = 1.0 - min(gridLine, 1.0);
      
      // 声波扫描环
      float dist = length(vUv - 0.5) * 2.0;
      float wave1 = abs(dist - mod(uTime * 0.3, 1.5)) < 0.08 ? 1.0 : 0.0;
      float wave2 = abs(dist - mod(uTime * 0.3 + 0.75, 1.5)) < 0.06 ? 0.6 : 0.0;
      float wavePulse = wave1 + wave2;
      
      // RMS 呼吸能量
      float breath = uRMS * 0.5;
      float energy = gridMask * (0.3 + breath) + wavePulse * (0.8 + breath * 0.5);
      
      // 径向渐变
      float radial = 1.0 - smoothstep(0.0, 1.2, dist);
      
      vec3 col = mix(uColorPrimary, uColorSecondary, energy * radial);
      float alpha = energy * radial * 0.7;
      
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

// 粒子爆炸 Shader
const ExplosionParticleShader = {
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    uniform float uExplosionStart;
    
    attribute vec3 velocity;
    attribute float delay;
    attribute vec3 color;
    
    varying vec3 vColor;
    varying float vAlpha;
    
    void main() {
      vColor = pow(color, vec3(0.4545));
      
      float explosionProgress = max(0.0, (uProgress - uExplosionStart) / (1.0 - uExplosionStart));
      float particleProgress = max(0.0, (explosionProgress - delay * 0.3) / 0.7);
      
      vec3 pos = position;
      if (particleProgress > 0.0) {
        pos += velocity * particleProgress * particleProgress * 20.0;
      }
      
      vAlpha = particleProgress > 0.0 ? 0.54 * (1.0 - smoothstep(0.7,1.0,particleProgress)) : 0.0;
      
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = clamp((3.6 + delay * 2.0) * (47.0 / max(1.0,-mvPosition.z)), 4.0, 18.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    
    void main() {
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      if (dist > 0.5) discard;
      
      float glow = pow(max(0.0, 1.0 - dist * 2.0), 2.5);
      float alpha = vAlpha * glow;
      
      gl_FragColor = vec4(vColor, alpha);
    }
  `,
};

export const Act1_FogAndAwakening: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const gridRef = useRef<THREE.Mesh>(null);
  const gridMatRef = useRef<THREE.ShaderMaterial>(null);
  const ghostInstanceRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const particleMatRef = useRef<THREE.ShaderMaterial>(null);
  const handTilesRef = useRef<THREE.Group>(null);

  const colorPrimary = useMemo(() => new THREE.Color(PALETTE.engineBlue), []);
  const colorSecondary = useMemo(() => new THREE.Color(PALETTE.brightCyan), []);
  const colorGold = useMemo(() => new THREE.Color(PALETTE.warmGold), []);
  const colorEmerald = useMemo(() => new THREE.Color('#0B5D4B'), []);

  // 深空网格材质
  const gridMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: DeepSpaceGridShader.vertexShader,
      fragmentShader: DeepSpaceGridShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uRMS: { value: 0 },
        uColorPrimary: { value: colorPrimary },
        uColorSecondary: { value: colorSecondary },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [colorPrimary, colorSecondary]);

  // 暗牌幽灵实例（102 张）
  const ghostData = useMemo(() => {
    const count = 102;
    const dummy = new THREE.Object3D();
    const tempColor = new THREE.Color();
    const geometry = new RoundedBoxGeometry(.3,.408,.156,2,.023);
    
    const material = new THREE.MeshBasicMaterial({
      color: colorPrimary,
      transparent: true,
      opacity: 0.15,
      wireframe: true,
      depthWrite: false,
    });

    const positions: THREE.Vector3[] = [];
    const rotations: THREE.Euler[] = [];
    const phases: number[] = [];
    const radii: number[] = [];

    for (let i = 0; i < count; i++) {
      const seed = i * 0.123;
      const layer = Math.floor(i / 34);
      const indexInLayer = i % 34;
      
      const radius = 8 + layer * 1.2;
      const angle = (indexInLayer / 34) * Math.PI * 2 + seededSigned(seed) * 0.3;
      const height = seededSigned(seed + 0.5) * 2 + layer * 0.5;
      
      positions.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius
      ));
      
      rotations.push(new THREE.Euler(
        seededSigned(seed + 1) * 0.4,
        angle + Math.PI / 2,
        seededSigned(seed + 2) * 0.3
      ));
      
      phases.push(seededRandom(seed + 3));
      radii.push(radius);
    }

    return { count, geometry, material, dummy, tempColor, positions, rotations, phases, radii };
  }, [colorPrimary]);

  // 粒子爆炸系统（2200 颗）
  const particleData = useMemo(() => {
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const delays = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      const seed = i * 0.0731;
      const radius = seededRandom(seed) * 3;
      const theta = seededRandom(seed + 0.1) * Math.PI * 2;
      const phi = (seededRandom(seed + 0.2) - 0.5) * Math.PI;
      
      positions[i * 3] = Math.cos(theta) * Math.cos(phi) * radius;
      positions[i * 3 + 1] = Math.sin(phi) * radius;
      positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * radius;
      
      const speed = 0.5 + seededRandom(seed + 0.3) * 1.5;
      const vTheta = seededRandom(seed + 0.4) * Math.PI * 2;
      const vPhi = (seededRandom(seed + 0.5) - 0.5) * Math.PI;
      
      velocities[i * 3] = Math.cos(vTheta) * Math.cos(vPhi) * speed;
      velocities[i * 3 + 1] = Math.sin(vPhi) * speed;
      velocities[i * 3 + 2] = Math.sin(vTheta) * Math.cos(vPhi) * speed;
      
      delays[i] = seededRandom(seed + 0.6);
      
      const colorChoice = seededRandom(seed + 0.7);
      const color = colorChoice > 0.5 ? colorPrimary : colorGold;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('delay', new THREE.BufferAttribute(delays, 1));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const material = new THREE.ShaderMaterial({
      vertexShader: ExplosionParticleShader.vertexShader,
      fragmentShader: ExplosionParticleShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uExplosionStart: { value: 0.92 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    
    return { geometry, material };
  }, [colorPrimary, colorGold]);

  // 更新逻辑
  useLayoutEffect(() => {
    if (!active) return;

    // 深空网格
    if (gridMatRef.current) {
      gridMatRef.current.uniforms.uTime.value = localT;
      gridMatRef.current.uniforms.uRMS.value = audio.rms;
    }

    // 手牌动画
    if (handTilesRef.current) {
      handTilesRef.current.children.forEach((child, i) => {
        const tileProgress = clamp01((progress - i * 0.02) / 0.3);
        const springY = easeOutCubic(tileProgress) * 1.5 - 0.5;
        
        // 坍缩聚能阶段
        const collapseProgress = progress >= 0.84 ? (progress - 0.84) / 0.16 : 0;
        const heroScale = 1.2-.2*smoothstep(.4,.65,progress);
        const collapseScale = heroScale * (1.0 - easeInOutCubic(collapseProgress) * 0.3);
        const collapseShake = collapseProgress > 0 
          ? Math.sin(localT * 60 + i) * 0.02 * collapseProgress 
          : 0;
        
        child.position.y = springY + collapseShake;
        child.scale.setScalar(collapseScale);
        
        const arcAngle = (i - 6.5) * 0.18;
        child.position.x = Math.sin(arcAngle) * 6;
        child.position.z = -Math.cos(arcAngle) * 6 + 2;
        child.rotation.y = -arcAngle * .31 + .13*Math.cos(i*1.4);
        child.rotation.x = -.19 + Math.sin(localT * 2 + i) * 0.03;
      });
    }

    // 暗牌幽灵矩阵
    if (ghostInstanceRef.current) {
      const { dummy, positions, rotations, phases, radii } = ghostData;
      
      for (let i = 0; i < ghostData.count; i++) {
        const phase = phases[i];
        const revealProgress = clamp01((progress - phase * 0.3) / 0.4);
        const scale = easeOutCubic(revealProgress);
        
        // 公转
        const orbitSpeed = 0.1 + phase * 0.05;
        const orbitAngle = localT * orbitSpeed + phase * Math.PI * 2;
        const radius = radii[i];
        
        const x = Math.cos(orbitAngle) * radius;
        const z = Math.sin(orbitAngle) * radius;
        const y = positions[i].y + Math.sin(localT * 0.5 + phase * 10) * 0.3;
        
        // 坍缩聚能
        const collapseProgress = progress >= 0.84 ? (progress - 0.84) / 0.16 : 0;
        const collapseX = lerp(x, 0, easeInOutCubic(collapseProgress));
        const collapseY = lerp(y, 0, easeInOutCubic(collapseProgress));
        const collapseZ = lerp(z, 0, easeInOutCubic(collapseProgress));
        const collapseScale = scale * (1.0 - collapseProgress * 0.6);
        
        dummy.position.set(collapseX, collapseY, collapseZ);
        dummy.rotation.copy(rotations[i]);
        dummy.rotation.y += localT * 0.3;
        dummy.scale.setScalar(collapseScale);
        dummy.updateMatrix();
        
        ghostInstanceRef.current.setMatrixAt(i, dummy.matrix);
      }
      
      ghostInstanceRef.current.instanceMatrix.needsUpdate = true;
    }

    // 粒子爆炸
    if (particleMatRef.current) {
      particleMatRef.current.uniforms.uTime.value = localT;
      particleMatRef.current.uniforms.uProgress.value = progress;
    }

  }, [active, localT, progress, audio, ghostData]);

  return (
    <group ref={groupRef} visible={active}>
      {/* 深空网格底面 */}
      <mesh
        ref={gridRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -3, 0]}
        material={gridMaterial}
      >
        <planeGeometry args={[40, 40, 1, 1]} />
        <shaderMaterial ref={gridMatRef} attach="material" {...gridMaterial} />
      </mesh>

      {/* 14 张手牌 */}
      <group ref={handTilesRef}>
        {HAND_TILES.map((tileCode, i) => (
          <group key={i}><LuxuryMahjongTile code={tileCode} scale={.52}/></group>
        ))}
      </group>

      {/* 102 张暗牌幽灵 */}
      <instancedMesh
        ref={ghostInstanceRef}
        args={[ghostData.geometry, ghostData.material, ghostData.count]}
      />

      {/* 粒子爆炸系统 */}
      <points ref={particlesRef} geometry={particleData.geometry}>
        <shaderMaterial
          ref={particleMatRef}
          attach="material"
          {...particleData.material}
        />
      </points>

      {/* 环境光 */}
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 8, 5]} intensity={1.2} color={colorSecondary} />
      <pointLight position={[-5, 3, -5]} intensity={0.8} color={colorGold} />
      <spotLight
        position={[0, 10, 0]}
        angle={0.5}
        penumbra={0.5}
        intensity={0.6}
        color={colorPrimary}
        castShadow
      />
    </group>
  );
};

