import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { lerp, smoothstep, easeInOutCubic, easeOutCubic, seededSigned } from '../math';
import { ACTS } from '../timeline';

export interface CameraRigProps {
  t: number;
  audio: { rms: number; sub: number; hi: number };
}

export const CameraRig: React.FC<CameraRigProps> = ({ t, audio }) => {
  const camera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    // Determine current act
    let currentAct = 0;
    let localT = t;
    let actStart = 0;
    
    for (let i = 0; i < ACTS.length; i++) {
      const actEnd = actStart + ACTS[i].duration;
      if (t >= actStart && t < actEnd) {
        currentAct = i;
        localT = t - actStart;
        break;
      }
      actStart = actEnd;
    }

    const progress = localT / ACTS[currentAct].duration;

    // Camera positions and targets for each act
    let position = new THREE.Vector3(0, 5, 20);
    let target = new THREE.Vector3(0, 0, 0);

    // Drop shake parameters
    const drop1Time = 15.74;
    const drop2Time = 64.43;
    const shakeDuration = 0.45;
    const shakeAmplitude = 0.14;

    let shake = new THREE.Vector3(0, 0, 0);

    // Check for drop shakes
    if (t >= drop1Time && t < drop1Time + shakeDuration) {
      const shakeT = (t - drop1Time) / shakeDuration;
      const intensity = (1 - shakeT) * audio.sub * shakeAmplitude;
      shake.x = seededSigned(t * 100) * intensity;
      shake.y = seededSigned(t * 100 + 1) * intensity;
      shake.z = seededSigned(t * 100 + 2) * intensity * 0.5;
    } else if (t >= drop2Time && t < drop2Time + shakeDuration) {
      const shakeT = (t - drop2Time) / shakeDuration;
      const intensity = (1 - shakeT) * audio.sub * shakeAmplitude;
      shake.x = seededSigned(t * 100 + 3) * intensity;
      shake.y = seededSigned(t * 100 + 4) * intensity;
      shake.z = seededSigned(t * 100 + 5) * intensity * 0.5;
    }

    // Act-specific camera paths
    switch (currentAct) {
      case 0:
        position.set(3*Math.cos(progress*Math.PI),5.8,13);
        target.z=-1.8;
        break;
      case 1: {
        const reveal = smoothstep(3.4,8.1,localT);
        position.set(0,17+reveal,25+6*reveal);
        target.set(0,1.6,-6+12*reveal);
        break;
      }
      case 2: {
        const push = smoothstep(8,13,localT);
        position.set(0,3.4,14.4-2.1*push);
        target.y=1.35+.55*push;
        break;
      }
      case 3:
        position.set(1.4*Math.sin(progress*6.28),5.6,11.8);
        target.set(0,.65,-.6);
        break;
      case 4:
        position.set(0,.6+2.4*progress,17-1.6*progress);
        break;
      case 5: {
        const lock = smoothstep(.3,.54,progress);
        position.set(0,2*(1-lock),16-6*lock);
        break;
      }
    }

    // Apply shake
    position.add(shake);

    // Update camera
    camera.position.copy(position);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }, [t, audio.sub, camera]);

  return null;
};

