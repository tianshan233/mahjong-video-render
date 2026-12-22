import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { clamp01, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutExpo, seededRandom } from '../math';
import { PALETTE } from '../timeline';
import {LuxuryMahjongTile} from '../components/LuxuryMahjongTile';

export interface ActSceneProps {
  active: boolean;
  t: number;
  localT: number;
  progress: number;
  audio: { rms: number; sub: number; hi: number };
}

export const Act6_RustHudDescent: React.FC<ActSceneProps> = ({
  active,
  t,
  localT,
  progress,
  audio,
}) => {
  const lock = smoothstep(.32,.53,progress);
  const gearRingRef = useRef<THREE.InstancedMesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const beamsRef = useRef<THREE.Group>(null);
  const terminalsRef = useRef<THREE.Group>(null);
  const tableFrameRef = useRef<THREE.Group>(null);
  const tilesRef = useRef<THREE.Group>(null);

  // Gear ring instances
  const gearInstances = useMemo(() => {
    const count = 24;
    const dummy = new THREE.Object3D();
    const tempGeometry = new THREE.BoxGeometry(0.5, 1.2, 0.3);
    
    return { count, dummy, geometry: tempGeometry };
  }, []);

  // Inner ring
  const innerRingGeometry = useMemo(() => new THREE.TorusGeometry(3.5, 0.05, 16, 128), []);
  const innerRingMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    metalness: 0.95,
    roughness: 0.1,
    emissive: new THREE.Color('#94A3B8'),
    emissiveIntensity: 0.5,
  }), []);

  // Beams geometry
  const beamGeometry = useMemo(() => new THREE.CylinderGeometry(0.08, 0.08, 20, 8), []);
  const beamMaterials = useMemo(() => [
    new THREE.MeshBasicMaterial({ color: PALETTE.skyBlue, transparent: true, opacity: 0.8 }),
    new THREE.MeshBasicMaterial({ color: PALETTE.skyWarmGold, transparent: true, opacity: 0.8 }),
    new THREE.MeshBasicMaterial({ color: PALETTE.emeraldGreen, transparent: true, opacity: 0.8 }),
  ], []);

  // Terminal frames
  const terminals = useMemo(() => [
    { position: [-9, 0, 0] as [number, number, number], width: 4, height: 2.5, label: 'WIN' },
    { position: [0, 0, 0] as [number, number, number], width: 4.6, height: 2.9, label: 'MAC' },
    { position: [9, 0, 0] as [number, number, number], width: 2.5, height: 5, label: 'AND' },
  ], []);

  const terminalLines = useMemo(() => terminals.map(({width, height}) => {
    const points: THREE.Vector3[] = [
      new THREE.Vector3(-width / 2, -height / 2, 0),
      new THREE.Vector3(width / 2, -height / 2, 0),
      new THREE.Vector3(width / 2, height / 2, 0),
      new THREE.Vector3(-width / 2, height / 2, 0),
      new THREE.Vector3(-width / 2, -height / 2, 0),
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: PALETTE.skyBlue,
      transparent: true,
      opacity: 0,
    });
    return new THREE.Line(geometry, material);
  }), [terminals]);

  // Table frame
  const tableFrame = useMemo(() => {
    const width = 8;
    const depth = 8;
    const points: THREE.Vector3[] = [
      new THREE.Vector3(-width / 2, 0, -depth / 2),
      new THREE.Vector3(width / 2, 0, -depth / 2),
      new THREE.Vector3(width / 2, 0, depth / 2),
      new THREE.Vector3(-width / 2, 0, depth / 2),
      new THREE.Vector3(-width / 2, 0, -depth / 2),
    ];
    
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: PALETTE.skyBlue, transparent: true, opacity: 0 }),
    );
  }, []);

  // Update animations
  useLayoutEffect(() => {
    if (!active) return;

    const contractProgress = smoothstep(0.0, 0.25, progress);
    const baseScale = lerp(2.5, 1.0, contractProgress);

    // Update gear ring
    if (gearRingRef.current) {
      const { count, dummy } = gearInstances;
      const outerRadius = 5 * baseScale;
      
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + localT * 0.5;
        const x = Math.cos(angle) * outerRadius;
        const z = Math.sin(angle) * outerRadius;
        
        dummy.position.set(x, z, 0);
        dummy.rotation.set(0.35, .22, angle + Math.PI / 2);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        
        gearRingRef.current.setMatrixAt(i, dummy.matrix);
      }
      
      gearRingRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update inner ring
    if (innerRingRef.current) {
      innerRingMaterial.emissiveIntensity = .75-.55*lock;
      innerRingRef.current.rotation.z = localT * 0.3;
      innerRingRef.current.scale.setScalar(baseScale * 1.22);
    }

    // Update beams
    if (beamsRef.current) {
      const beamAlpha = smoothstep(0.2, 0.35, progress) * (1-lock)*0.24;
      beamsRef.current.children.forEach((beam, i) => {
        const mat = (beam as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = beamAlpha;
      });
    }

    // Update terminals
    if (terminalsRef.current) {
      const terminalAlpha = smoothstep(0.14, 0.29, progress)*(1-lock);
      terminalsRef.current.visible = terminalAlpha > .01;
      terminalsRef.current.traverse((child) => {
        if (child instanceof THREE.Line) {
          const mat = child.material as THREE.LineBasicMaterial;
          mat.opacity = terminalAlpha;
        }
      });
    }

    // Update table frame
    const tableAlpha = 0;
    if (tableFrameRef.current) {
      tableFrameRef.current.traverse((child) => {
        if (child instanceof THREE.Line) {
          const mat = child.material as THREE.LineBasicMaterial;
          mat.opacity = tableAlpha;
        }
      });
    }

    // Update tiles
    if (tilesRef.current) {
      tilesRef.current.children.forEach((tile, i) => {
        const enter = easeOutCubic(clamp01((progress-.45-i*.024)/.12));
        tile.position.set((i-1.5)*1.88, .97+.24*(1-enter), 0);
        tile.scale.setScalar(1.42*enter);
        tile.visible = enter>0;
      });
    }
  }, [active, localT, progress, audio, gearInstances, terminals]);

  return (
    <group visible={active}>
      <group position={[0,2.4*lock,-5-4*lock]} scale={1-.16*lock}>
      <directionalLight position={[-3,5,8]} intensity={2.8*(1-lock)} />
      <instancedMesh
        ref={gearRingRef}
        args={[gearInstances.geometry, undefined, gearInstances.count]}
      >
        <meshStandardMaterial color={PALETTE.skyWarmGold} metalness={0.64} roughness={0.21} emissive="#94A3B8" emissiveIntensity={.22*(1-lock)} transparent opacity={1-.83*lock} />
      </instancedMesh>

      {/* Inner ring */}
      <mesh ref={innerRingRef} geometry={innerRingGeometry} material={innerRingMaterial} />

      <mesh><torusGeometry args={[4.52,.025,12,160]}/><meshBasicMaterial color="#60DCFF" transparent opacity={.85*(1-lock)}/></mesh>
      </group>
      {/* Beams */}
      <group ref={beamsRef}>
        {[-1, 0, 1].map((offset, i) => (
          <mesh
            key={i}
            geometry={beamGeometry}
            material={beamMaterials[i]}
            position={[offset * 4, 0, -8]}
            rotation={[0, 0, Math.PI / 2]}
          />
        ))}
      </group>

      {/* Terminals */}
      <group ref={terminalsRef}>
        {terminals.map((term, i) => {
          const { width, height } = term;
          return (
            <group key={i} position={term.position}>
              <primitive object={terminalLines[i]} />
              <mesh><planeGeometry args={[width,height]}/><meshBasicMaterial color="#55CAFA" transparent opacity={.1*(1-lock)}/></mesh>
              <mesh position={[0,height*.44+.04*Math.sin(localT*5),.02]}><planeGeometry args={[width*.95,.035]}/><meshBasicMaterial color="#92F4FF" transparent opacity={.82*(1-lock)}/></mesh>
              <mesh position={[0, -height / 2 - 0.3, 0]}>
                <boxGeometry args={[width, 0.1, 0.5]} />
                <meshStandardMaterial
                  color={PALETTE.engineBlue}
                  emissive={new THREE.Color(PALETTE.engineBlue)}
                  emissiveIntensity={0.5}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Table frame */}
      <group ref={tableFrameRef} position={[0, -1, 2]}>
        <primitive object={tableFrame} />
      </group>

      {/* Tiles */}
      <group ref={tilesRef}>
        {['1m','5mr','9m','E'].map((code,i)=>(
          <group key={code} rotation={[-.08+.035*i,[-.19,-.15,.16,.2][i],0]}>
            <LuxuryMahjongTile code={code} scale={1.15} accentColor={i===1?PALETTE.gold:undefined}/>
          </group>
        ))}
      </group>

      {/* Lighting */}
      <pointLight position={[0, 5, 0]} intensity={2} color={'#94A3B8'} distance={20} />
      <ambientLight intensity={0.4} />
    </group>
  );
};

