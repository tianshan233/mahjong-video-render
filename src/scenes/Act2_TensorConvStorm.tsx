import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { clamp01, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutExpo, seededRandom, seededSigned } from '../math';
import { PALETTE } from '../timeline';

export interface ActSceneProps {
  active: boolean;
  t: number;
  localT: number;
  progress: number;
  audio: { rms: number; sub: number; hi: number };
}

// 张量柱林配置
const TENSOR_COLS = 34;
const TENSOR_DEPTH = 24;
const TENSOR_COUNT = TENSOR_COLS * TENSOR_DEPTH;

// 卷积核配置
const CONV_KERNEL_SIZE = 3;
const CONV_GROUP_COUNT = 3;

// 决策柱配置
const DECISION_COLUMNS = 46;
const ILLEGAL_COLUMNS = 35;

// 柱子粒子喷射 Shader
const ColumnParticleShader = {
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    
    attribute float intensity;
    attribute vec3 velocity;
    attribute vec3 color;
    
    varying vec3 vColor;
    varying float vAlpha;
    
    void main() {
      vColor = color;
      
      float particleLife = mod(uTime * 2.0 + intensity * 3.0, 1.0);
      vec3 pos = position + velocity * particleLife * 5.0;
      
      vAlpha = (1.0 - particleLife) * intensity * 0.8;
      
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = clamp(180.0 / max(1.0,-mvPosition.z), 3.0, 9.0);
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
      
      float glow = pow(max(0.0, 1.0 - dist * 2.0), 3.0);
      float alpha = vAlpha * glow;
      
      gl_FragColor = vec4(vColor, alpha);
    }
  `,
};

// 卷积核发光 Shader
const ConvKernelShader = {
  vertexShader: `
    varying vec3 vPosition;
    void main() {
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uIntensity;
    uniform vec3 uColor;
    
    varying vec3 vPosition;
    
    void main() {
      float edge = 1.0 - smoothstep(0.4, 0.5, length(vPosition.xy));
      float glow = edge * uIntensity;
      
      gl_FragColor = vec4(uColor, glow * 0.7);
    }
  `,
};

// 决策激光平面 Shader
const LaserPlaneShader = {
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uProgress;
    uniform vec3 uColor;
    
    varying vec2 vUv;
    
    void main() {
      float edge = smoothstep(0.0, 0.1, vUv.y) * (1.-smoothstep(.97,1.,vUv.y));
      float scanLine = abs(sin(vUv.x * 60.0)) * 0.3 + 0.7;
      float alpha = uProgress * edge * scanLine * 0.9;
      
      gl_FragColor = vec4(vec3(1.,.035,.13)+.32*pow(abs(2.*vUv.y-1.),6.), alpha);
    }
  `,
};

export const Act2_TensorConvStorm: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const tensorInstanceRef = useRef<THREE.InstancedMesh>(null);
  const convKernelsRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const particleMatRef = useRef<THREE.ShaderMaterial>(null);
  const decisionColumnsRef = useRef<THREE.Group>(null);
  const laserPlaneRef = useRef<THREE.Mesh>(null);
  const laserMatRef = useRef<THREE.ShaderMaterial>(null);

  const colorDeepBlue = useMemo(() => new THREE.Color('#0B2447'), []);
  const colorBrightCyan = useMemo(() => new THREE.Color(PALETTE.brightCyan), []);
  const colorWarmGold = useMemo(() => new THREE.Color(PALETTE.warmGold), []);
  const colorBrightGold = useMemo(() => new THREE.Color(PALETTE.brightGold), []);
  const colorOrange = useMemo(() => new THREE.Color(PALETTE.industrialOrange), []);
  const colorRed = useMemo(() => new THREE.Color(PALETTE.criticalRed), []);

  // 张量柱林实例
  const tensorData = useMemo(() => {
    const dummy = new THREE.Object3D();
    const tempColor = new THREE.Color();
    const geometry = new THREE.BoxGeometry(0.3, 1, 0.3);
    
    const material = new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 tint; void main(){float h=position.y+.5; tint=mix(vec3(.043,.141,.278),instanceColor,h)*(.62+.38*max(0.,dot(normal,normalize(vec3(.28,.83,.46))))); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}',
    });

    const baseHeights: number[] = [];
    const phases: number[] = [];
    const cols: number[] = [];
    const depths: number[] = [];

    for (let d = 0; d < TENSOR_DEPTH; d++) {
      for (let c = 0; c < TENSOR_COLS; c++) {
        const seed = (d * TENSOR_COLS + c) * 0.0417;
        baseHeights.push(1.5 + seededRandom(seed) * 2.5);
        phases.push(seededRandom(seed + 0.1));
        cols.push(c);
        depths.push(d);
      }
    }

    return { count: TENSOR_COUNT, geometry, material, dummy, tempColor, baseHeights, phases, cols, depths };
  }, [colorBrightCyan]);

  // 卷积核组
  const convKernelData = useMemo(() => {
    const kernels: { position: THREE.Vector3; phase: number }[] = [];
    
    for (let g = 0; g < CONV_GROUP_COUNT; g++) {
      const seed = g * 0.271;
      kernels.push({
        position: new THREE.Vector3(0, 0, 0),
        phase: seededRandom(seed),
      });
    }

    const geometry = new THREE.BoxGeometry(1, 0.8, 0.8);
    const material = new THREE.ShaderMaterial({
      vertexShader: ConvKernelShader.vertexShader,
      fragmentShader: ConvKernelShader.fragmentShader,
      uniforms: {
        uIntensity: { value: 1.0 },
        uColor: { value: colorOrange },
      },
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });

    return { kernels, geometry, material };
  }, [colorOrange]);

  // 柱顶粒子喷射系统
  const particleData = useMemo(() => {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const intensities = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      const seed = i * 0.0631;
      const col = Math.floor(seededRandom(seed) * TENSOR_COLS);
      const depth = Math.floor(seededRandom(seed + 0.1) * TENSOR_DEPTH);
      
      const x = (col - TENSOR_COLS / 2) * 1.2;
      const z = (depth - TENSOR_DEPTH / 2) * 1.2 - 10;
      const y = 2;
      
      positions[i * 3] = x + seededSigned(seed + 0.2) * 0.15;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z + seededSigned(seed + 0.3) * 0.15;
      
      velocities[i * 3] = seededSigned(seed + 0.4) * 0.3;
      velocities[i * 3 + 1] = 1.0 + seededRandom(seed + 0.5) * 1.5;
      velocities[i * 3 + 2] = seededSigned(seed + 0.6) * 0.3;
      
      intensities[i] = seededRandom(seed + 0.7);
      
      const colorMix = seededRandom(seed + 0.8);
      const color = colorMix > 0.6 ? colorWarmGold : colorBrightGold;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('intensity', new THREE.BufferAttribute(intensities, 1));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const material = new THREE.ShaderMaterial({
      vertexShader: ColumnParticleShader.vertexShader,
      fragmentShader: ColumnParticleShader.fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    
    return { geometry, material };
  }, [colorWarmGold, colorBrightGold]);

  // 决策柱阵列
  const decisionData = useMemo(() => {
    const columns: { isLegal: boolean; baseHeight: number; phase: number }[] = [];
    
    for (let i = 0; i < DECISION_COLUMNS; i++) {
      const seed = i * 0.0892;
      const isLegal = i >= ILLEGAL_COLUMNS;
      columns.push({
        isLegal,
        baseHeight: 2 + seededRandom(seed) * 3,
        phase: seededRandom(seed + 0.1),
      });
    }

    return columns;
  }, []);

  // 激光平面材质
  const laserMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: LaserPlaneShader.vertexShader,
      fragmentShader: LaserPlaneShader.fragmentShader,
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: colorRed },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [colorRed]);

  // 更新逻辑
  useLayoutEffect(() => {
    if (!active) return;

    // 张量柱林动态高度
    if (tensorInstanceRef.current) {
      const { dummy, tempColor, baseHeights, phases, cols, depths } = tensorData;
      
      // 从 Act 1 粒子汇聚拔地而起
      const riseProgress = 0.16 + 0.84*clamp01(progress / 0.15);
      
      for (let i = 0; i < tensorData.count; i++) {
        const col = cols[i];
        const depth = depths[i];
        const baseHeight = baseHeights[i];
        const phase = phases[i];
        
        // 音频驱动波动
        const audioWave = audio.sub * 0.8 + audio.rms * 0.4;
        const wavePulse = Math.sin(localT * 3 - col * 0.2 - depth * 0.1) * 0.5 + 0.5;
        const heightMultiplier = 1.0 + audioWave * wavePulse * 1.5;
        
        const finalHeight = baseHeight * heightMultiplier * easeOutExpo(riseProgress);
        
        // 颜色渐变：深海蓝 → 亮青 → 暖金峰顶
        const wave = Math.exp(-Math.pow((col - (localT*5)%34)/2.4,2));
        tempColor.setRGB(.22,.74,.97).lerp(colorOrange, wave).lerp(colorBrightGold, wave**5);
        tempColor.multiplyScalar(0.56 + 0.44*wavePulse);
        const x = (col - TENSOR_COLS / 2) * 1.2;
        const z = (depth - TENSOR_DEPTH / 2) * 1.2 - 10;
        
        dummy.position.set(x, finalHeight / 2, z);
        dummy.scale.set(1, finalHeight, 1);
        dummy.updateMatrix();
        
        tensorInstanceRef.current.setMatrixAt(i, dummy.matrix);
        tensorInstanceRef.current.setColorAt(i, tempColor);
      }
      
      tensorInstanceRef.current.instanceMatrix.needsUpdate = true;
      if (tensorInstanceRef.current.instanceColor) {
        tensorInstanceRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 卷积核扫描动画
    if (convKernelsRef.current && progress < 0.58) {
      convKernelsRef.current.children.forEach((child, g) => {
        const kernel = convKernelData.kernels[g];
        const scanProgress = (progress + kernel.phase) % 1.0;
        const colPosition = scanProgress * (TENSOR_COLS - CONV_KERNEL_SIZE);
        
        const x = (colPosition - TENSOR_COLS / 2 + CONV_KERNEL_SIZE / 2) * 1.2;
        const z = -10 - g * 3;
        const y = 3 + Math.sin(localT * 2 + g) * 0.5;
        
        child.position.set(x, y, z);
        
        // 扫过时增强发光
        const nearestCol = Math.round(colPosition);
        const activation = 1.0 - Math.abs(colPosition - nearestCol);
        if (!(child instanceof THREE.Mesh)) return;
        const mat = child.material as THREE.ShaderMaterial;
        if (mat.uniforms) {
          mat.uniforms.uIntensity.value = 0.6 + activation * 1.4 + audio.hi * 0.5;
        }
      });
    }

    // 粒子喷射
    if (particleMatRef.current) {
      particleMatRef.current.uniforms.uTime.value = localT;
      particleMatRef.current.uniforms.uProgress.value = progress;
    }

    // 决策柱阵列（后半段）
    const decisionProgress = progress >= 0.58 ? (progress - 0.58) / 0.42 : 0;
    if (decisionColumnsRef.current && decisionProgress > 0) {
      decisionColumnsRef.current.visible = true;
      
      decisionColumnsRef.current.children.forEach((child, i) => {
        const data = decisionData[i];
        const riseDelay = data.phase * 0.2;
        const riseP = clamp01((decisionProgress - riseDelay) / 0.25);
        
        const x = (i - 22.5) * 0.78;
        const baseY = data.baseHeight * easeOutCubic(riseP);
        
        // 激光切割效果（progress 0.72 对应 decisionProgress ≈ 0.33）
        const cutProgress = smoothstep(0.46,0.84,decisionProgress);
        
        let finalHeight = baseY;
        let emissiveIntensity = data.isLegal ? 0.5 : 0.1;
        
        if (!data.isLegal && cutProgress > 0) {
          // 非法柱腰斩坍缩
          finalHeight = lerp(baseY, 0.22, cutProgress);
          emissiveIntensity = 0.35;
        } else if (data.isLegal && cutProgress >= 1.0) {
          // 合法柱爆发高亮
          emissiveIntensity = 0.8 + Math.sin(localT * 8 + i) * 0.15;
        }
        
        child.position.set(x, finalHeight / 2, 8);
        child.scale.set(0.92, finalHeight, 1.4);
        
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = emissiveIntensity;
      });
    } else if (decisionColumnsRef.current) {
      decisionColumnsRef.current.visible = false;
    }

    // 激光平面
    if (laserMatRef.current && decisionProgress >= 0.33) {
      const laserP = clamp01((decisionProgress - 0.33) / 0.15);
      laserMatRef.current.uniforms.uProgress.value = laserP;
      
      if (laserPlaneRef.current) {
        laserPlaneRef.current.visible = laserP > 0 && decisionProgress < 0.94;
        laserPlaneRef.current.position.y = lerp(2.0,0.18,smoothstep(0.55,0.84,decisionProgress));
      }
    } else if (laserPlaneRef.current) {
      laserPlaneRef.current.visible = false;
    }

  }, [active, localT, progress, audio, tensorData, convKernelData, decisionData]);

  return (
    <group ref={groupRef} visible={active}>
      {/* 张量柱林 1012×34 */}
      <instancedMesh
        ref={tensorInstanceRef}
        args={[tensorData.geometry, tensorData.material, tensorData.count]}
        castShadow
        receiveShadow
      >
        <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(tensorData.count * 3), 3]} />
      </instancedMesh>

      {/* 卷积核扫描组 */}
      <group ref={convKernelsRef}>
        {convKernelData.kernels.map((_, i) => (
          <mesh key={i} geometry={convKernelData.geometry}>
            <shaderMaterial attach="material" {...convKernelData.material} />
          </mesh>
        ))}
      </group>

      {/* 柱顶粒子喷射 */}
      <points ref={particlesRef} geometry={particleData.geometry}>
        <shaderMaterial
          ref={particleMatRef}
          attach="material"
          {...particleData.material}
        />
      </points>

      {/* 决策柱阵列（46 根）*/}
      <group ref={decisionColumnsRef} visible={false}>
        {decisionData.map((data, i) => (
          <mesh key={i} castShadow receiveShadow>
            <boxGeometry args={[0.6, 1, 0.6]} />
            <meshStandardMaterial
              color={data.isLegal ? colorBrightCyan : '#4B1818'}
              emissive={data.isLegal ? colorBrightCyan : colorRed}
              emissiveIntensity={0.5}
              metalness={0.7}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* 激光切割平面 */}
      <mesh
        ref={laserPlaneRef}
        position={[-4.29, 2, 8]}
        rotation={[-Math.PI/2, 0, 0]}
        visible={false}
      >
        <planeGeometry args={[27.4, 2.6]} />
        <shaderMaterial ref={laserMatRef} attach="material" {...laserMaterial} />
      </mesh>

      {/* 照明 */}
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 10, -10]} intensity={1.5} color={colorBrightCyan} />
      <pointLight position={[-10, 5, 0]} intensity={1.0} color={colorOrange} />
      <pointLight position={[10, 5, 0]} intensity={1.0} color={colorWarmGold} />
      <spotLight
        position={[0, 15, 10]}
        angle={0.6}
        penumbra={0.5}
        intensity={1.2}
        color={colorBrightGold}
        castShadow
      />
    </group>
  );
};
