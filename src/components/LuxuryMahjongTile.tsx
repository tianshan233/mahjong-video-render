import React from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {tileMaps} from '../tiles';

const H = 1.36, D = .52;
const front = new RoundedBoxGeometry(1,H,D*.68,5,.075);
const back = new RoundedBoxGeometry(.992,H*.992,D*.36,5,.072);
const ivory = new THREE.MeshPhysicalMaterial({color:'#FBF6EA',roughness:.14,metalness:.02,
  clearcoat:1,clearcoatRoughness:.06,reflectivity:.95});
const jade = new THREE.MeshPhysicalMaterial({color:'#0D7A56',roughness:.10,metalness:.06,
  clearcoat:1,clearcoatRoughness:.04,sheen:.25,sheenColor:new THREE.Color('#34D399')});
const gold = new THREE.MeshPhysicalMaterial({color:'#C39752',metalness:.78,roughness:.23});

function rectangle(w:number,h:number,r:number) {
  const s=new THREE.Shape(), x=w/2,y=h/2;
  s.moveTo(-x+r,-y);
  s.lineTo(x-r,-y); s.absarc(x-r,-y+r,r,-Math.PI/2,0,false);
  s.lineTo(x,y-r); s.absarc(x-r,y-r,r,0,Math.PI/2,false);
  s.lineTo(-x+r,y); s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI,false);
  s.lineTo(-x,-y+r); s.absarc(-x+r,-y+r,r,Math.PI,1.5*Math.PI,false);
  return s;
}
const waist=new THREE.ExtrudeGeometry(rectangle(.964,H-.036,.065),{
  depth:.009,bevelSize:.004,bevelThickness:.004,bevelSegments:3,
});
const face=new THREE.ShapeGeometry(rectangle(.88,H*.90,.046));
const {uv,position}=face.attributes;
for(let i=0;i<uv.count;i++) uv.setXY(i,position.getX(i)/.88+.5,position.getY(i)/(H*.90)+.5);
const outline=rectangle(.963,H-.037,.074);
outline.holes.push(rectangle(.949,H-.051,.067));
const rim=new THREE.ShapeGeometry(outline);

type Props={code:string; scale?:number; accentColor?:string; accentIntensity?:number};
export const LuxuryMahjongTile:React.FC<Props>=({code,scale=1,accentColor,accentIntensity=.72})=>{
  const maps=tileMaps(code);
  return <group scale={scale}>
    <mesh geometry={back} material={jade} position-z={-D*.32}/>
    <mesh geometry={waist} material={gold} position-z={-D*.16-.0045}/>
    <mesh geometry={front} material={ivory} position-z={D*.16}/>
    <mesh geometry={face} position-z={D*.5+.004}>
      <meshPhysicalMaterial {...maps} bumpScale={.038} roughness={.16} metalness={.02}
        clearcoat={1} clearcoatRoughness={.07}/>
    </mesh>
    {accentColor && <mesh geometry={rim} position-z={.245}>
      <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={accentIntensity}/>
    </mesh>}
  </group>;
};
