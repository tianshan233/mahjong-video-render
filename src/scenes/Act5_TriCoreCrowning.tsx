import React, { useMemo, useRef, useLayoutEffect } from 'react';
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

export const Act5_TriCoreCrowning: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const spiralTubesRef = useRef<THREE.Group>(null);
  const coreOuterRef = useRef<THREE.Mesh>(null);
  const coreInnerRef = useRef<THREE.Mesh>(null);
  const coreFrameRef = useRef<THREE.LineSegments>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const mountainRidgeRef = useRef<THREE.Group>(null);
  const shaderMat1Ref = useRef<THREE.ShaderMaterial>(null);
  const shaderMat2Ref = useRef<THREE.ShaderMaterial>(null);
  const shaderMat3Ref = useRef<THREE.ShaderMaterial>(null);
  const particleMatRef = useRef<THREE.ShaderMaterial>(null);

  // Spiral tube shader
  const spiralShader = useMemo(() => ({
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uProgress;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        float pulse = sin(vUv.x * 20.0 - uTime * 8.0) * 0.5 + 0.5;
        float fade = mix(0.42, 1.0, smoothstep(0.0, 0.3, uProgress)) * (1.0 - smoothstep(0.85, 1.0, uProgress));
        float glow = pulse * fade;
        vec3 color = uColor * (0.6 + glow * 1.4);
        float alpha = fade * (0.12 + pow(pulse,4.) * 0.78);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  }), []);

  // Particle shader
  const particleShader = useMemo(() => ({
    vertexShader: `
      uniform float uTime;
      uniform float uProgress;
      attribute vec3 aVelocity;
      attribute float aPhase;
      varying float vBrightness;
      
      void main() {
        vec3 pos = position;
        float t = uProgress * 2.0 + aPhase;
        pos += aVelocity * t;
        
        float compression = smoothstep(0.3, 0.7, uProgress);
        pos *= (1.0 - compression * 0.23);
        
        float flicker = sin(uTime * 10.0 + aPhase * 20.0) * 0.5 + 0.5;
        vBrightness = flicker * smoothstep(0.0, 0.2, uProgress) * (1.0 - smoothstep(0.8, 1.0, uProgress));
        
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = 2.0 + vBrightness * 4.0;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      varying float vBrightness;
      
      void main() {
        vec2 center = gl_PointCoord - 0.5;
        float dist = length(center);
        if (dist > 0.5) discard;
        
        float alpha = (1.0 - dist * 2.0) * vBrightness;
        vec3 color = mix(uColor1, uColor2, vBrightness);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  }), []);

  // Create spiral tubes geometry
  const spiralTubes = useMemo(() => {
    const tubes: Array<{ geometry: THREE.TubeGeometry; color: string; material: THREE.ShaderMaterial }> = [];
    const colors = [PALETTE.engineBlue, PALETTE.emeraldGreen, PALETTE.skyWarmGold];
    
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const radius = 12;
      const points: THREE.Vector3[] = [];
      
      for (let j = 0; j <= 100; j++) {
        const t = j / 100;
        const spiralAngle = angle + t * Math.PI * 2.6;
        const spiralRadius = radius * (1 - t * 0.7);
        const x = Math.cos(spiralAngle) * spiralRadius;
        const y = Math.sin(spiralAngle) * spiralRadius * .55 + 1;
        const z = -7 + t*5;
        points.push(new THREE.Vector3(x, y, z));
      }
      
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, 200, 0.075, 10, false);
      
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(colors[i]) },
          uProgress: { value: 0 },
        },
        vertexShader: spiralShader.vertexShader,
        fragmentShader: spiralShader.fragmentShader,
        transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending,
      });
      
      tubes.push({ geometry, color: colors[i], material });
    }
    
    return tubes;
  }, [spiralShader]);

  // Create core geometries
  const coreGeometry = useMemo(() => ({
    outer: new THREE.IcosahedronGeometry(2.2, 1),
    inner: new THREE.IcosahedronGeometry(1.8, 1),
    frame: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.5, 0)),
  }), []);

  const coreMaterials = useMemo(() => ({
    outer: new THREE.MeshStandardMaterial({
      color: PALETTE.skyWarmGold,
      metalness: 0.95,
      roughness: 0.15,
      emissive: new THREE.Color(PALETTE.skyWarmGold),
      emissiveIntensity: 0.18, flatShading: true, transparent:true, opacity:.68,
    }),
    inner: new THREE.MeshStandardMaterial({
      color: PALETTE.engineBlue,
      metalness: 0.9,
      roughness: 0.2,
      emissive: new THREE.Color(PALETTE.engineBlue),
      emissiveIntensity: 1.4, flatShading:true,
    }),
    frame: new THREE.LineBasicMaterial({
      color: PALETTE.goldBright,
      linewidth: 2,
    }),
  }), []);

  // Create particles
  const particleGeometry = useMemo(() => {
    const count = 1400;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    
    for (let i = 0; i < count; i++) {
      const seed = i / count;
      const theta = seededRandom(seed * 10) * Math.PI * 2;
      const phi = seededRandom(seed * 10 + 1) * Math.PI;
      const r = 5 + seededRandom(seed * 10 + 2) * 10;
      
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r;
      positions[i * 3 + 2] = Math.cos(phi) * r * .35;
      
      velocities[i * 3] = seededSigned(seed * 10 + 3) * 2;
      velocities[i * 3 + 1] = seededSigned(seed * 10 + 4) * 2;
      velocities[i * 3 + 2] = seededSigned(seed * 10 + 5) * 2;
      
      phases[i] = seededRandom(seed * 10 + 6);
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    
    return geometry;
  }, []);

  const particleMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uColor1: { value: new THREE.Color(PALETTE.skyWarmGold) },
      uColor2: { value: new THREE.Color(PALETTE.engineBlue) },
    },
    vertexShader: particleShader.vertexShader,
    fragmentShader: particleShader.fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), [particleShader]);

  // Create mountain ridge
  const mountainRidge = useMemo(() => {
    return Array.from({length:6}, (_, i) => {
      const lead = i===5;
      const color = lead ? '#FDE68A' : ['#286DD1','#42A3FF','#93D8FA','#51D5E3','#78ABFF'][i];
      const knots = Array.from({length:41}, (_, j) => {
        const u=j/40;
        const y=-5.2+i*0.83+(lead?8:5)*u**1.7 + .42*Math.sin(16*u+i) + seededSigned(i*100+j)*.35;
        return new THREE.Vector3(32*u-16,y,-5-i*.72);
      });
      const path = new THREE.CatmullRomCurve3(knots);
      const wall = new THREE.PlaneGeometry(1,1,160,1);
      const pos = wall.getAttribute('position');
      const rgb = new THREE.Color(color);
      const colors=[];
      for(let j=0;j<pos.count;j++){
        const p=path.getPoint((j%161)/160);
        pos.setXYZ(j,p.x,j<161?p.y:-11,p.z);
        colors.push(...(j<161?rgb.toArray():[0,0,0]));
      }
      wall.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      return {wall,color,path,lead};
    });
  }, []);

  // Update animations
  useLayoutEffect(() => {
    if (!active) return;

    // Update spiral tubes
    spiralTubes.forEach((tube, i) => {
      if (i === 0 && shaderMat1Ref.current) {
        shaderMat1Ref.current.uniforms.uTime.value = localT;
        shaderMat1Ref.current.uniforms.uProgress.value = progress;
      }
      if (i === 1 && shaderMat2Ref.current) {
        shaderMat2Ref.current.uniforms.uTime.value = localT;
        shaderMat2Ref.current.uniforms.uProgress.value = progress;
      }
      if (i === 2 && shaderMat3Ref.current) {
        shaderMat3Ref.current.uniforms.uTime.value = localT;
        shaderMat3Ref.current.uniforms.uProgress.value = progress;
      }
    });

    // Update core
    const coreScale = 1 + audio.sub * 0.3;
    const coreAppear = smoothstep(0.0, 0.19, progress);
    
    if (coreOuterRef.current) {
      coreOuterRef.current.scale.setScalar(coreScale * coreAppear);
      coreOuterRef.current.rotation.y = localT * 0.5;
    }
    
    if (coreInnerRef.current) {
      coreInnerRef.current.scale.setScalar(coreScale * coreAppear * 0.9);
      coreInnerRef.current.rotation.y = -localT * 0.7;
    }
    
    if (coreFrameRef.current) {
      coreFrameRef.current.scale.setScalar(coreScale * coreAppear);
      coreFrameRef.current.rotation.y = localT * 0.3;
    }

    // Update particles
    if (particleMatRef.current) {
      particleMatRef.current.uniforms.uTime.value = localT;
      particleMatRef.current.uniforms.uProgress.value = progress;
    }

    if(mountainRidgeRef.current) mountainRidgeRef.current.position.y = -2*(1-smoothstep(0,.45,progress));
  }, [active, localT, progress, audio.sub, spiralTubes]);

  return (
    <group visible={active}>
      {/* Spiral tubes */}
      <group ref={spiralTubesRef}>
        {spiralTubes.map((tube, i) => (
          <mesh key={i} geometry={tube.geometry} material={tube.material}>
            {i === 0 && <primitive object={tube.material} ref={shaderMat1Ref} />}
            {i === 1 && <primitive object={tube.material} ref={shaderMat2Ref} />}
            {i === 2 && <primitive object={tube.material} ref={shaderMat3Ref} />}
          </mesh>
        ))}
      </group>

      {/* Core */}
      <group position={[0, 1.1, 0]} scale={1.18}>
        <mesh ref={coreOuterRef} geometry={coreGeometry.outer} material={coreMaterials.outer} />
        <mesh ref={coreInnerRef} geometry={coreGeometry.inner} material={coreMaterials.inner} />
        <lineSegments ref={coreFrameRef} geometry={coreGeometry.frame} material={coreMaterials.frame} />
      </group>

      {/* Particles */}
      <points ref={particlesRef} geometry={particleGeometry} material={particleMaterial}>
        <primitive object={particleMaterial} ref={particleMatRef} />
      </points>

      {/* Mountain ridge */}
      <group ref={mountainRidgeRef}>
        {mountainRidge.map(({wall,color,path,lead},i)=>(
          <group key={i}>
            <mesh geometry={wall}>
              <meshBasicMaterial vertexColors transparent depthWrite={false} opacity={lead?.26:.14} blending={THREE.AdditiveBlending}/>
            </mesh>
            {[1,4].map(k=><mesh key={k}>
              <tubeGeometry args={[path,240,(lead?.055:.035)*k,6,false]}/>
              <meshBasicMaterial color={color} transparent opacity={k===1?.94:.14} depthWrite={false} blending={THREE.AdditiveBlending}/>
            </mesh>)}
            {lead && <mesh position={path.getPoint(1)}><sphereGeometry args={[.16,16,12]}/><meshBasicMaterial color="#FFF5BD"/></mesh>}
          </group>
        ))}
      </group>

      {/* Lighting */}
      <pointLight position={[0, 0, 0]} intensity={2} color={PALETTE.skyWarmGold} distance={30} />
      <pointLight position={[10, 10, 10]} intensity={1} color={PALETTE.engineBlue} distance={40} />
      <ambientLight intensity={0.3} />
    </group>
  );
};

