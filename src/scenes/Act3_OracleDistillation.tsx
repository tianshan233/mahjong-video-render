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

// 中轴能量裂隙 Shader
const RiftShaderMaterial = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 },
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
    uniform float uProgress;
    varying vec2 vUv;
    
    void main() {
      vec2 uv = vUv - 0.5;
      float d = abs(uv.x);
      float flow = sin(vUv.y * 12.0 - uTime * 3.0) * 0.5 + 0.5;
      float edge = exp(-9.0*d) + 0.55*exp(-85.0*abs(uv.x-.016*sin(vUv.y*52.+uTime*3.)));
      
      vec3 plasma = vec3(0.22, 0.74, 0.97) * flow;
      plasma += vec3(0.95, 0.76, 0.42) * pow(edge, 2.0);
      
      float alpha = edge * (0.6 + flow * 0.4);
      gl_FragColor = vec4(plasma, alpha);
    }
  `,
});

// 能量环管道 Shader
const TubeFlowShaderMaterial = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(PALETTE.gold) },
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
    uniform vec3 uColor;
    varying vec2 vUv;
    
    void main() {
      float flow = fract(vUv.x * 3.0 - uTime * 2.0);
      float pulse = pow(flow, 0.5) * (1.0 - flow);
      float alpha = pulse * 0.8;
      
      gl_FragColor = vec4(uColor, alpha);
    }
  `,
});

export const Act3_OracleDistillation: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const { viewport } = useThree();
  
  // Refs
  const riftMatRef = useRef<THREE.ShaderMaterial>(null);
  const leftParticlesRef = useRef<THREE.InstancedMesh>(null);
  const rightShardsRef = useRef<THREE.InstancedMesh>(null);
  const oracleOrbitRef = useRef<THREE.InstancedMesh>(null);
  const tubesRef = useRef<THREE.Group>(null);
  const leftCardRef = useRef<THREE.Group>(null);
  const rightCardRef = useRef<THREE.Group>(null);
  const finalCardRef = useRef<THREE.Group>(null);
  const teacherCoreRef = useRef<THREE.Mesh>(null);
  const studentCoreRef = useRef<THREE.Mesh>(null);

  // 左側粒子（綠色+10）
  const leftParticlesGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.15, 0.15);
    return geo;
  }, []);

  const leftParticlesMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({ 
      color: new THREE.Color(PALETTE.emerald),
      transparent: true,
      side: THREE.DoubleSide,
    });
  }, []);

  const leftParticlesCount = 350;
  const leftParticlesData = useMemo(() => {
    const data: Array<{ seed: number; angle: number; radius: number; height: number }> = [];
    for (let i = 0; i < leftParticlesCount; i++) {
      data.push({
        seed: seededRandom(i * 73),
        angle: seededRandom(i * 137) * Math.PI * 2,
        radius: 1.5 + seededRandom(i * 211) * 1.2,
        height: seededRandom(i * 97) * 8.0,
      });
    }
    return data;
  }, []);

  // 右側碎片（紅色晶體）
  const rightShardsGeometry = useMemo(() => {
    return new THREE.OctahedronGeometry(0.12, 0);
  }, []);

  const rightShardsMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.red),
      emissive: new THREE.Color(PALETTE.red),
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2,
    });
  }, []);

  const rightShardsCount = 48;
  const rightShardsData = useMemo(() => {
    const data: Array<{ seed: number; angle: number; speed: number }> = [];
    for (let i = 0; i < rightShardsCount; i++) {
      data.push({
        seed: seededRandom(i * 83),
        angle: (i / rightShardsCount) * Math.PI * 2,
        speed: 0.8 + seededRandom(i * 157) * 1.5,
      });
    }
    return data;
  }, []);

  // Oracle 軌道節點
  const oracleOrbitGeometry = useMemo(() => {
    return new THREE.SphereGeometry(0.08, 8, 8);
  }, []);

  const oracleOrbitMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.gold),
      emissive: new THREE.Color(PALETTE.gold),
      emissiveIntensity: 1.2,
      metalness: 0.9,
      roughness: 0.1,
    });
  }, []);

  const oracleOrbitCount = 51;
  const oracleOrbitData = useMemo(() => {
    const data: Array<{ angle: number; radius: number; phase: number }> = [];
    for (let i = 0; i < oracleOrbitCount; i++) {
      data.push({
        angle: (i / oracleOrbitCount) * Math.PI * 2,
        radius: 1.8,
        phase: seededRandom(i * 199) * Math.PI * 2,
      });
    }
    return data;
  }, []);

  // 36條貝塞爾管道
  const tubeGeometries = useMemo(() => {
    const tubes: Array<{ geometry: THREE.TubeGeometry; material: THREE.ShaderMaterial }> = [];
    for (let i = 0; i < 36; i++) {
      const isLeft = i < 18;
      const startX = isLeft ? -4.2 : 4.2;
      const startY = seededSigned(i * 127) * 1.5;
      const startZ = seededSigned(i * 211) * 1.0;
      
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(startX, startY, startZ),
        new THREE.Vector3(startX * 0.5, startY + 2.0, startZ * 0.5),
        new THREE.Vector3(0, -1.0, 0),
        new THREE.Vector3(0, -2.5, 0)
      );
      
      const geometry = new THREE.TubeGeometry(curve, 32, 0.04, 8, false);
      const material = TubeFlowShaderMaterial.clone();
      material.uniforms.uColor.value = new THREE.Color(PALETTE.gold);
      
      tubes.push({ geometry, material });
    }
    return tubes;
  }, []);

  // 臨時物件複用
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // 更新邏輯
  useLayoutEffect(() => {
    if (!active) return;

    // 裂隙 Shader
    if (riftMatRef.current) {
      riftMatRef.current.uniforms.uTime.value = localT;
      riftMatRef.current.uniforms.uProgress.value = progress;
    }

    // 左側粒子
    if (leftParticlesRef.current) {
      for (let i = 0; i < leftParticlesCount; i++) {
        const data = leftParticlesData[i];
        const riseProgress = clamp01((progress - data.seed * 0.3) / 0.7);
        const y = lerp(-2.0, data.height, easeOutCubic(riseProgress));
        const x = -4.2 + Math.cos(data.angle + localT * 0.5) * data.radius;
        const z = Math.sin(data.angle + localT * 0.5) * data.radius;
        
        tempObject.position.set(x, y, z);
        tempObject.rotation.y = localT * 2.0;
        tempObject.scale.setScalar(0.8 + audio.rms * 0.4);
        tempObject.updateMatrix();
        leftParticlesRef.current.setMatrixAt(i, tempObject.matrix);
        
        const alpha = smoothstep(0.0, 0.2, riseProgress) * (1.0 - smoothstep(0.8, 1.0, riseProgress));
        tempColor.set(PALETTE.emerald).multiplyScalar(alpha);
        leftParticlesRef.current.setColorAt(i, tempColor);
      }
      leftParticlesRef.current.instanceMatrix.needsUpdate = true;
      if (leftParticlesRef.current.instanceColor) {
        leftParticlesRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 右側碎片爆炸
    if (rightShardsRef.current) {
      const explodeStart = 0.25;
      const explodeProgress = clamp01((progress - explodeStart) / 0.75);
      
      for (let i = 0; i < rightShardsCount; i++) {
        const data = rightShardsData[i];
        const dist = explodeProgress * data.speed * 4.0;
        const x = 4.2 + Math.cos(data.angle) * dist;
        const y = Math.sin(data.angle) * dist;
        const z = seededSigned(i * 311) * dist * 0.5;
        
        tempObject.position.set(x, y, z);
        tempObject.rotation.set(localT * 3.0, localT * 2.5, localT * 4.0);
        tempObject.scale.setScalar(1.0 + audio.hi * 0.5);
        tempObject.updateMatrix();
        rightShardsRef.current.setMatrixAt(i, tempObject.matrix);
        
        const alpha = explodeProgress > 0 ? smoothstep(0.0, 0.1, explodeProgress) * (1.0 - smoothstep(0.7, 1.0, explodeProgress)) : 0;
        tempColor.set(PALETTE.red).multiplyScalar(alpha);
        rightShardsRef.current.setColorAt(i, tempColor);
      }
      rightShardsRef.current.instanceMatrix.needsUpdate = true;
      if (rightShardsRef.current.instanceColor) {
        rightShardsRef.current.instanceColor.needsUpdate = true;
      }
    }

    // Oracle 軌道節點
    if (oracleOrbitRef.current) {
      for (let i = 0; i < oracleOrbitCount; i++) {
        const data = oracleOrbitData[i];
        const angle = data.angle + localT * 1.5 + data.phase;
        const x = Math.cos(angle) * data.radius;
        const z = Math.sin(angle) * data.radius;
        
        tempObject.position.set(x, 3.6, z);
        tempObject.scale.setScalar(0.6 + audio.sub * 0.4);
        tempObject.updateMatrix();
        oracleOrbitRef.current.setMatrixAt(i, tempObject.matrix);
      }
      oracleOrbitRef.current.instanceMatrix.needsUpdate = true;
    }

    // 管道更新
    if (tubesRef.current) {
      const tubeProgress = clamp01((progress - 0.45) / 0.55);
      tubesRef.current.children.forEach((child) => {
        const mesh = child as THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>;
        if (mesh.material.uniforms) {
          mesh.material.uniforms.uTime.value = localT;
        }
        mesh.visible = tubeProgress > 0;
        mesh.scale.setScalar(smoothstep(0.0, 0.2, tubeProgress));
      });
    }

    // 左牌
    if (leftCardRef.current) {
      leftCardRef.current.position.x = -4.2;
      leftCardRef.current.position.y = 0;
      leftCardRef.current.rotation.y = -.16 + Math.sin(localT * 1.4) * .08;
      leftCardRef.current.scale.setScalar(1.35);
    }

    // 右牌
    if (rightCardRef.current) {
      const explodeStart = 0.25;
      const shake = progress > explodeStart ? Math.sin(localT * 20.0) * 0.1 * audio.hi : 0;
      rightCardRef.current.position.x = 4.2 + shake;
      rightCardRef.current.position.y = shake;
      rightCardRef.current.rotation.y = .16 + Math.sin(localT * 1.4 + 0.8) * .08;
      rightCardRef.current.scale.setScalar(1.35);
    }

    // 最終東牌
    if (finalCardRef.current) {
      const finalProgress = clamp01((progress - 0.7) / 0.3);
      finalCardRef.current.position.y = lerp(-6.0, 1.0, easeOutExpo(finalProgress));
      finalCardRef.current.rotation.y = .21+.035*Math.sin(localT);
      finalCardRef.current.scale.setScalar(1.8 * smoothstep(0.0, 0.3, finalProgress));
      finalCardRef.current.visible = finalProgress > 0;
    }

    // 老師核心
    if (teacherCoreRef.current) {
      teacherCoreRef.current.rotation.y = localT * 0.8;
      teacherCoreRef.current.rotation.x = Math.sin(localT * 0.5) * 0.2;
    }

    // 學生核心
    if (studentCoreRef.current) {
      studentCoreRef.current.scale.setScalar(0.8 + audio.rms * 0.3);
    }

  }, [active, localT, progress, audio, leftParticlesData, rightShardsData, oracleOrbitData, leftParticlesCount, rightShardsCount, oracleOrbitCount, tempObject, tempColor]);

  return (
    <group visible={active}>
      {/* 中軸能量裂隙 */}
      <mesh position={[0, 0, -2]}>
        <planeGeometry args={[1.65, 12]} />
        <primitive object={RiftShaderMaterial} ref={riftMatRef} />
      </mesh>

      {/* 左側宇宙 - 赤五萬 + 綠色粒子 */}
      <group ref={leftCardRef}>
        <LuxuryMahjongTile code="5mr" scale={1.8} accentColor={PALETTE.emerald}/>
      </group>

      <instancedMesh
        ref={leftParticlesRef}
        args={[leftParticlesGeometry, leftParticlesMaterial, leftParticlesCount]}
      />

      {/* 綠色能量環 */}
      <mesh position={[-4.2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.5, 0.08, 16, 64]} />
        <meshStandardMaterial
          color={PALETTE.emerald}
          emissive={PALETTE.emerald}
          emissiveIntensity={0.8}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh position={[-4.2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.0, 0.06, 16, 64]} />
        <meshStandardMaterial
          color={PALETTE.emerald}
          emissive={PALETTE.emerald}
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* 右側宇宙 - 赤五萬 + 紅色爆炸 */}
      <group ref={rightCardRef}>
        <LuxuryMahjongTile code="5mr" scale={1.8} accentColor={PALETTE.red}/>
      </group>

      <instancedMesh
        ref={rightShardsRef}
        args={[rightShardsGeometry, rightShardsMaterial, rightShardsCount]}
      />

      {/* 衝擊波環 */}
      <mesh position={[4.2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.2, 32]} />
        <meshBasicMaterial color={PALETTE.red} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* 上方老師核心 */}
      <group position={[0, 3.6, 0]}>
        <mesh ref={teacherCoreRef}>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            emissive={PALETTE.gold}
            emissiveIntensity={1.5}
            metalness={0.9}
            roughness={0.1}
            wireframe
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial
            color={PALETTE.goldBright}
            emissive={PALETTE.goldBright}
            emissiveIntensity={2.0}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        
        {/* 51個軌道節點 */}
        <instancedMesh
          ref={oracleOrbitRef}
          args={[oracleOrbitGeometry, oracleOrbitMaterial, oracleOrbitCount]}
        />

        {/* 六邊形屏蔽罩 */}
        <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.0, 2.0, 0.05, 6]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            transparent
            opacity={0.3}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* 下方學生核心 */}
      <mesh ref={studentCoreRef} position={[0, -2.5, 0]}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial
          color={PALETTE.blue}
          emissive={PALETTE.blue}
          emissiveIntensity={1.8}
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* 36條貝塞爾管道 */}
      <group ref={tubesRef}>
        {tubeGeometries.map((tube, i) => (
          <mesh key={i} geometry={tube.geometry} material={tube.material} />
        ))}
      </group>

      {/* 最終東牌 */}
      <group ref={finalCardRef}>
        <LuxuryMahjongTile code="E" scale={1.8} accentColor={PALETTE.gold}/>
        {/* 金色光柱 */}
        <mesh position={[0, -2.0, 0]}>
          <cylinderGeometry args={[0.6, 0.8, 4.0, 32, 1, true]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            emissive={PALETTE.gold}
            emissiveIntensity={1.2}
            transparent
            opacity={0.4}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* 環境光與聚光燈 */}
      <ambientLight intensity={0.3} />
      <pointLight position={[-4.2, 0, 2]} intensity={2.0} color={PALETTE.emerald} distance={8} />
      <pointLight position={[4.2, 0, 2]} intensity={2.5} color={PALETTE.red} distance={8} />
      <pointLight position={[0, 3.6, 0]} intensity={3.0} color={PALETTE.gold} distance={10} />
      <pointLight position={[0, -2.5, 0]} intensity={2.0} color={PALETTE.blue} distance={6} />
    </group>
  );
};
