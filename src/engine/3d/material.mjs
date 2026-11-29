import {clamp} from '../timing.mjs';
export function color(hex){if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Expected #RRGGBB color');return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
export function material(p={}){const m={baseColor:'#90a4b8',metallic:0,roughness:.6,emissive:0,texture:null,...p};color(m.baseColor);for(const k of ['metallic','roughness','emissive'])if(!Number.isFinite(m[k])||m[k]<0||m[k]>1)throw Error('Invalid '+k);return m}
export function shade(m,n,light=[-.4,.65,.7]){let diffuse=Math.max(0,n[0]*light[0]+n[1]*light[1]+n[2]*light[2]),spec=Math.pow(Math.max(0,n[0]*light[0]*.5+n[1]*light[1]*.5+n[2]*.85),2+20*(1-m.roughness));return clamp(.27+diffuse*(.68-.16*m.metallic)+spec*(.12+.45*m.metallic)+m.emissive)}
export function shadedColor(m,amount){return 'rgb('+color(m.baseColor).map(x=>Math.round(x*amount)).join(',')+')'}
export function texture(p={}){const t={kind:'checker',colors:['#32465b','#a4bfd2'],cells:8,...p};if(!['checker','stripes'].includes(t.kind)||!Array.isArray(t.colors)||t.colors.length!==2||!Number.isInteger(t.cells)||t.cells<1||t.cells>64)throw Error('Invalid texture');t.colors.forEach(color);return t}
const cache=new WeakMap();
export function textureCanvas(t){if(cache.has(t))return cache.get(t);const a=document.createElement('canvas');a.width=a.height=128;const c=a.getContext('2d');for(let y=0;y<t.cells;y++)for(let x=0;x<t.cells;x++){c.fillStyle=t.colors[(t.kind==='stripes'?x:x+y)%2];c.fillRect(x*128/t.cells,y*128/t.cells,128/t.cells+.5,128/t.cells+.5)}cache.set(t,a);return a}
