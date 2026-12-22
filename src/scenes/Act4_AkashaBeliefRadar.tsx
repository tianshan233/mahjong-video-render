import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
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

// 熱力矩陣 Shader
const HeatmapShaderMaterial = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uAudioSub: { value: 0 },
    uPlayerIndex: { value: 0 }, // 0=上家, 1=對家, 2=下家
  },
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    uniform float uAudioSub;
    varying vec2 vUv;
    varying float vDisplacement;
    
    void main() {
      vUv = uv;
      
      // 波動效果
      float wave = sin(uv.x * 34.0 + uTime * 2.0) * cos(uv.y * 24.0 - uTime * 1.5);
      vDisplacement = wave * 0.05 * uAudioSub;
      
      vec3 newPosition = position + normal * (vDisplacement + position.x*position.x*.05);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uProgress;
    uniform float uAudioSub;
    uniform float uPlayerIndex;
    varying vec2 vUv;
    varying float vDisplacement;
    
    vec3 heatmap(float t) {
      vec3 deepBlue = vec3(0.024, 0.075, 0.149);
      vec3 cyan = vec3(0.22, 0.74, 0.97);
      vec3 gold = vec3(0.898, 0.757, 0.424);
      vec3 red = vec3(0.957, 0.247, 0.369);
      
      if (t < 0.33) {
        return mix(deepBlue, cyan, t / 0.33);
      } else if (t < 0.66) {
        return mix(cyan, gold, (t - 0.33) / 0.33);
      } else {
        return mix(gold, red, (t - 0.66) / 0.34);
      }
    }
    
    void main() {
      
      vec2 p = vUv + .065*vec2(sin(uTime*.52+uPlayerIndex*2.),cos(uTime*.37+uPlayerIndex));
      float heat = 0.0;
      heat += exp(-dot(p-vec2(0.23,0.38),p-vec2(0.23,0.38))*38.0);
      heat += exp(-dot(p-vec2(0.68,0.58),p-vec2(0.68,0.58))*52.0);
      heat += exp(-dot(p-vec2(0.48,0.78),p-vec2(0.48,0.78))*64.0)*0.8;
      heat = clamp(heat * (0.98 + uAudioSub * 0.06), 0.0, 1.0);
      
      vec3 color = heatmap(heat);
      
      // 網格線
      vec2 grid = abs(fract(vUv * vec2(34.0, 51.0) - 0.5) - 0.5);
      grid /= fwidth(vUv*vec2(34.,51.));
      float gridLine = 1.0 - smoothstep(0.0, 0.8, min(grid.x, grid.y));
      color = mix(color, vec3(0.18, 0.42, 0.60), gridLine * 0.22);
      
      float alpha = 0.85 + uAudioSub * 0.15;
      gl_FragColor = vec4(color, alpha);
    }
  `,
});

// 雷達掃描 Shader
const RadarShaderMaterial = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 },
    uAudioSub: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uAudioSub;
    varying vec2 vUv;
    
    void main() {
      vec2 center = vUv - 0.5;
      float dist = length(center);
      float angle = atan(center.y, center.x);
      
      // 旋轉掃描扇面
      float scanAngle = mod(uTime * 1.5, 6.28318);
      float angleDiff = mod(angle - scanAngle + 3.14159, 6.28318) - 3.14159;
      float scanFan = smoothstep(0.5, 0.0, abs(angleDiff));
      
      // 脈衝波紋
      float pulse = fract(dist * 4.0 - uTime * 2.0);
      pulse = smoothstep(0.0, 0.1, pulse) * (1.0 - smoothstep(0.1, 0.5, pulse));
      
      vec3 cyan = vec3(0.22, 0.74, 0.97);
      float alpha = scanFan * 0.6 + pulse * (0.4 + uAudioSub * 0.4);
      
      // 同心圓網格
      float rings = smoothstep(0.95, 1.0, fract(dist * 10.0));
      alpha = max(alpha, rings * 0.5);
      
      gl_FragColor = vec4(cyan, alpha);
    }
  `,
});

export const Act4_AkashaBeliefRadar: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const { viewport } = useThree();
  
  // Refs
  const heatmapRefs = useRef<Array<THREE.ShaderMaterial | null>>([null, null, null]);
  const radarMatRef = useRef<THREE.ShaderMaterial>(null);
  const dangerCard1Ref = useRef<THREE.Group>(null);
  const dangerCard2Ref = useRef<THREE.Group>(null);
  const dangerCard3Ref = useRef<THREE.Group>(null);
  const laserColumn1Ref = useRef<THREE.Mesh>(null);
  const laserColumn2Ref = useRef<THREE.Mesh>(null);
  const laserColumn3Ref = useRef<THREE.Mesh>(null);
  const probBars1Ref = useRef<THREE.InstancedMesh>(null);
  const probBars2Ref = useRef<THREE.InstancedMesh>(null);
  const probBars3Ref = useRef<THREE.InstancedMesh>(null);

  const heatmapMaterials = useMemo(() => {
    return [0, 1, 2].map((i) => {
      const mat = HeatmapShaderMaterial.clone();
      mat.uniforms.uPlayerIndex.value = i;
      return mat;
    });
  }, []);

  // 概率柱數據
  const probBarGeometry = useMemo(() => {
    return new THREE.BoxGeometry(0.08, 1.0, 0.08);
  }, []);

  const probBarMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.cyan),
      emissive: new THREE.Color(PALETTE.cyan),
      emissiveIntensity: 0.6,
      metalness: 0.7,
      roughness: 0.3,
    });
  }, []);

  const probBarCount = 6;
  const probBarData = useMemo(() => {
    return Array.from({ length: probBarCount }, (_, i) => ({
      angle: (i / probBarCount) * Math.PI * 2,
      height: 0.3 + seededRandom(i * 157) * 0.8,
    }));
  }, []);

  // 臨時物件
  const tempObject = useMemo(() => new THREE.Object3D(), []);

  // 更新邏輯
  useLayoutEffect(() => {
    if (!active) return;

    // 熱力矩陣
    heatmapRefs.current.forEach((mat, i) => {
      if (mat) {
        mat.uniforms.uTime.value = localT;
        mat.uniforms.uProgress.value = progress;
        mat.uniforms.uAudioSub.value = audio.sub;
      }
    });

    // 雷達
    if (radarMatRef.current) {
      radarMatRef.current.uniforms.uTime.value = localT;
      radarMatRef.current.uniforms.uAudioSub.value = audio.sub;
    }

    // 危險牌1 (4p) - progress 0.30
    if (dangerCard1Ref.current) {
      const appear1 = clamp01((progress - 0.30) / 0.15);
      dangerCard1Ref.current.position.set(-3.5, lerp(-2.0, 2.2, easeOutExpo(appear1)), 0);
      dangerCard1Ref.current.rotation.y = Math.sin(localT * 1.2) * 0.18;
      dangerCard1Ref.current.scale.setScalar(smoothstep(0.0, 0.3, appear1) * 1.125);
      dangerCard1Ref.current.visible = appear1 > 0;
      
      if (laserColumn1Ref.current) {
        laserColumn1Ref.current.visible = appear1 > 0.5;
        laserColumn1Ref.current.scale.y = appear1 > 0.5 ? lerp(0, 1.5, appear1) : 0;
      }
      
      // 概率柱
      if (probBars1Ref.current && appear1 > 0.7) {
        for (let i = 0; i < probBarCount; i++) {
          const data = probBarData[i];
          const radius = 0.6;
          const x = -3.5 + Math.cos(data.angle) * radius;
          const z = Math.sin(data.angle) * radius;
          const scaleY = data.height * (0.8 + audio.rms * 0.4);
          
          tempObject.position.set(x, 1.5 + scaleY * 0.5, z);
          tempObject.scale.set(1, scaleY, 1);
          tempObject.updateMatrix();
          probBars1Ref.current.setMatrixAt(i, tempObject.matrix);
        }
        probBars1Ref.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 危險牌2 (7s) - progress 0.50
    if (dangerCard2Ref.current) {
      const appear2 = clamp01((progress - 0.50) / 0.15);
      dangerCard2Ref.current.position.set(0, lerp(-2.0, 2.2, easeOutExpo(appear2)), -3.5);
      dangerCard2Ref.current.rotation.y = Math.sin(localT * 1.2 + 0.7) * 0.18;
      dangerCard2Ref.current.scale.setScalar(smoothstep(0.0, 0.3, appear2) * 1.125);
      dangerCard2Ref.current.visible = appear2 > 0;
      
      if (laserColumn2Ref.current) {
        laserColumn2Ref.current.visible = appear2 > 0.5;
        laserColumn2Ref.current.scale.y = appear2 > 0.5 ? lerp(0, 1.5, appear2) : 0;
      }
      
      if (probBars2Ref.current && appear2 > 0.7) {
        for (let i = 0; i < probBarCount; i++) {
          const data = probBarData[i];
          const radius = 0.6;
          const x = Math.cos(data.angle) * radius;
          const z = -3.5 + Math.sin(data.angle) * radius;
          const scaleY = data.height * (0.8 + audio.rms * 0.4);
          
          tempObject.position.set(x, 1.5 + scaleY * 0.5, z);
          tempObject.scale.set(1, scaleY, 1);
          tempObject.updateMatrix();
          probBars2Ref.current.setMatrixAt(i, tempObject.matrix);
        }
        probBars2Ref.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 危險牌3 (1m) - progress 0.68
    if (dangerCard3Ref.current) {
      const appear3 = clamp01((progress - 0.68) / 0.15);
      dangerCard3Ref.current.position.set(3.5, lerp(-2.0, 2.2, easeOutExpo(appear3)), 0);
      dangerCard3Ref.current.rotation.y = Math.sin(localT * 1.2 + 1.4) * 0.18;
      dangerCard3Ref.current.scale.setScalar(smoothstep(0.0, 0.3, appear3) * 1.125);
      dangerCard3Ref.current.visible = appear3 > 0;
      
      if (laserColumn3Ref.current) {
        laserColumn3Ref.current.visible = appear3 > 0.5;
        laserColumn3Ref.current.scale.y = appear3 > 0.5 ? lerp(0, 1.5, appear3) : 0;
      }
      
      if (probBars3Ref.current && appear3 > 0.7) {
        for (let i = 0; i < probBarCount; i++) {
          const data = probBarData[i];
          const radius = 0.6;
          const x = 3.5 + Math.cos(data.angle) * radius;
          const z = Math.sin(data.angle) * radius;
          const scaleY = data.height * (0.8 + audio.rms * 0.4);
          
          tempObject.position.set(x, 1.5 + scaleY * 0.5, z);
          tempObject.scale.set(1, scaleY, 1);
          tempObject.updateMatrix();
          probBars3Ref.current.setMatrixAt(i, tempObject.matrix);
        }
        probBars3Ref.current.instanceMatrix.needsUpdate = true;
      }
    }

  }, [active, localT, progress, audio, probBarData, probBarCount, tempObject]);

  return (
    <group visible={active}>
      {/* 三面熱力矩陣牆 */}
      {/* 左牆 - 上家 */}
      <mesh
        position={[-5.72, 1.0, -1.35]}
        rotation={[0, 1.02, 0]}
      >
        <planeGeometry args={[7.2, 4.2, 34, 51]} />
        <primitive
          object={heatmapMaterials[0]}
          ref={(el: THREE.ShaderMaterial | null) => {
            heatmapRefs.current[0] = el;
          }}
        />
      </mesh>

      {/* 中遠牆 - 對家 */}
      <mesh
        position={[0, 1.0, -4.45]}
        rotation={[0, 0, 0]}
      >
        <planeGeometry args={[7.2, 4.2, 34, 51]} />
        <primitive
          object={heatmapMaterials[1]}
          ref={(el: THREE.ShaderMaterial | null) => {
            heatmapRefs.current[1] = el;
          }}
        />
      </mesh>

      {/* 右牆 - 下家 */}
      <mesh
        position={[5.72, 1.0, -1.35]}
        rotation={[0, -1.02, 0]}
      >
        <planeGeometry args={[7.2, 4.2, 34, 51]} />
        <primitive
          object={heatmapMaterials[2]}
          ref={(el: THREE.ShaderMaterial | null) => {
            heatmapRefs.current[2] = el;
          }}
        />
      </mesh>

      {/* 中心雷達盤 */}
      <mesh position={[0, -1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.5, 64]} />
        <primitive object={RadarShaderMaterial} ref={radarMatRef} />
      </mesh>

      {/* 危險牌1 - 4p */}
      <group ref={dangerCard1Ref}>
        <LuxuryMahjongTile code="4p" scale={1.2} accentColor={PALETTE.red}/>
      </group>
      <mesh
        ref={laserColumn1Ref}
        position={[-3.5, 0.75, 0]}
      >
        <cylinderGeometry args={[0.05, 0.08, 1.5, 16]} />
        <meshStandardMaterial
          color={PALETTE.red}
          emissive={PALETTE.red}
          emissiveIntensity={2.0}
          transparent
          opacity={0.8}
        />
      </mesh>
      <instancedMesh
        ref={probBars1Ref}
        args={[probBarGeometry, probBarMaterial, probBarCount]}
      />

      {/* 危險牌2 - 7s */}
      <group ref={dangerCard2Ref}>
        <LuxuryMahjongTile code="7s" scale={1.2} accentColor={PALETTE.red}/>
      </group>
      <mesh
        ref={laserColumn2Ref}
        position={[0, 0.75, -3.5]}
      >
        <cylinderGeometry args={[0.05, 0.08, 1.5, 16]} />
        <meshStandardMaterial
          color={PALETTE.red}
          emissive={PALETTE.red}
          emissiveIntensity={2.0}
          transparent
          opacity={0.8}
        />
      </mesh>
      <instancedMesh
        ref={probBars2Ref}
        args={[probBarGeometry, probBarMaterial, probBarCount]}
      />

      {/* 危險牌3 - 1m */}
      <group ref={dangerCard3Ref}>
        <LuxuryMahjongTile code="1m" scale={1.2} accentColor={PALETTE.red}/>
      </group>
      <mesh
        ref={laserColumn3Ref}
        position={[3.5, 0.75, 0]}
      >
        <cylinderGeometry args={[0.05, 0.08, 1.5, 16]} />
        <meshStandardMaterial
          color={PALETTE.red}
          emissive={PALETTE.red}
          emissiveIntensity={2.0}
          transparent
          opacity={0.8}
        />
      </mesh>
      <instancedMesh
        ref={probBars3Ref}
        args={[probBarGeometry, probBarMaterial, probBarCount]}
      />

      {/* 環境光與聚光燈 */}
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 5, 0]} intensity={1.5} color={PALETTE.cyan} distance={15} />
      <pointLight position={[-5, 2, 0]} intensity={1.0} color={PALETTE.blue} distance={10} />
      <pointLight position={[0, 2, -5]} intensity={1.0} color={PALETTE.blue} distance={10} />
      <pointLight position={[5, 2, 0]} intensity={1.0} color={PALETTE.blue} distance={10} />
      <spotLight
        position={[0, 8, 0]}
        angle={Math.PI / 3}
        penumbra={0.5}
        intensity={2.0}
        color={PALETTE.cyan}
        castShadow
      />
    </group>
  );
};
