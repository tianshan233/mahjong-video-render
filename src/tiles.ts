import {staticFile} from 'remotion';
import * as THREE from 'three';
export interface TileSpec {
  code: string;
  label: string;
  suit: "m" | "p" | "s" | "z";
  num: number;
  isDora?: boolean;
  svgFile: string;
}

/** 34 标准日麻牌（赤五另列） */
export const STANDARD_TILES_34: readonly TileSpec[] = [
  { code: "1m", label: "一萬", suit: "m", num: 1, svgFile: "Man1.svg" },
  { code: "2m", label: "二萬", suit: "m", num: 2, svgFile: "Man2.svg" },
  { code: "3m", label: "三萬", suit: "m", num: 3, svgFile: "Man3.svg" },
  { code: "4m", label: "四萬", suit: "m", num: 4, svgFile: "Man4.svg" },
  { code: "5m", label: "五萬", suit: "m", num: 5, svgFile: "Man5.svg" },
  { code: "6m", label: "六萬", suit: "m", num: 6, svgFile: "Man6.svg" },
  { code: "7m", label: "七萬", suit: "m", num: 7, svgFile: "Man7.svg" },
  { code: "8m", label: "八萬", suit: "m", num: 8, svgFile: "Man8.svg" },
  { code: "9m", label: "九萬", suit: "m", num: 9, svgFile: "Man9.svg" },
  { code: "1p", label: "一筒", suit: "p", num: 1, svgFile: "Pin1.svg" },
  { code: "2p", label: "二筒", suit: "p", num: 2, svgFile: "Pin2.svg" },
  { code: "3p", label: "三筒", suit: "p", num: 3, svgFile: "Pin3.svg" },
  { code: "4p", label: "四筒", suit: "p", num: 4, svgFile: "Pin4.svg" },
  { code: "5p", label: "五筒", suit: "p", num: 5, svgFile: "Pin5.svg" },
  { code: "6p", label: "六筒", suit: "p", num: 6, svgFile: "Pin6.svg" },
  { code: "7p", label: "七筒", suit: "p", num: 7, svgFile: "Pin7.svg" },
  { code: "8p", label: "八筒", suit: "p", num: 8, svgFile: "Pin8.svg" },
  { code: "9p", label: "九筒", suit: "p", num: 9, svgFile: "Pin9.svg" },
  { code: "1s", label: "一索", suit: "s", num: 1, svgFile: "Sou1.svg" },
  { code: "2s", label: "二索", suit: "s", num: 2, svgFile: "Sou2.svg" },
  { code: "3s", label: "三索", suit: "s", num: 3, svgFile: "Sou3.svg" },
  { code: "4s", label: "四索", suit: "s", num: 4, svgFile: "Sou4.svg" },
  { code: "5s", label: "五索", suit: "s", num: 5, svgFile: "Sou5.svg" },
  { code: "6s", label: "六索", suit: "s", num: 6, svgFile: "Sou6.svg" },
  { code: "7s", label: "七索", suit: "s", num: 7, svgFile: "Sou7.svg" },
  { code: "8s", label: "八索", suit: "s", num: 8, svgFile: "Sou8.svg" },
  { code: "9s", label: "九索", suit: "s", num: 9, svgFile: "Sou9.svg" },
  { code: "E", label: "東", suit: "z", num: 1, svgFile: "Ton.svg" },
  { code: "S", label: "南", suit: "z", num: 2, svgFile: "Nan.svg" },
  { code: "W", label: "西", suit: "z", num: 3, svgFile: "Shaa.svg" },
  { code: "N", label: "北", suit: "z", num: 4, svgFile: "Pei.svg" },
  { code: "P", label: "白", suit: "z", num: 5, svgFile: "Haku.svg" },
  { code: "F", label: "發", suit: "z", num: 6, svgFile: "Hatsu.svg" },
  { code: "C", label: "中", suit: "z", num: 7, svgFile: "Chun.svg" },
] as const;


type Maps = {map: THREE.Texture; bumpMap: THREE.Texture};
const textures = new Map<string, Maps>();
let loading: Promise<void> | undefined;
const codes = [...STANDARD_TILES_34.map(t=>t.code), '5mr','5pr','5sr'];

export function preloadLuxuryTileTextures() {
  if (!loading) {
    const loader = new THREE.TextureLoader();
    const load = async (file: string, space: THREE.ColorSpace) => {
      const tex = await loader.loadAsync(staticFile('tiles_hi/' + file + '.png'));
      tex.colorSpace = space;
      tex.anisotropy = 8;
      tex.generateMipmaps = true;
      return tex;
    };
    loading = Promise.all(codes.map(async code => {
      const [map,bumpMap] = await Promise.all([
        load(code, THREE.SRGBColorSpace), load(code+'_bump', THREE.NoColorSpace),
      ]);
      textures.set(code,{map,bumpMap});
    })).then(()=>undefined);
  }
  return loading;
}

export function tileMaps(code: string) {
  const maps = textures.get(code.replace(/^0([mps])$/, '5$1r'));
  if (!maps) throw new Error('Missing luxury tile: ' + code);
  return maps;
}
