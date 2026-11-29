import {geometry} from '../3d/geometry.mjs';
import {material} from '../3d/material.mjs';
import {textStyle,fontString} from './layout.mjs';
// Binary glyph mask extrusion: real closed 3D cell surfaces, not offset 2D shadows.
export function extrudeMask(mask,w,h,{height=1,depth=.18}={}){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16384||mask.length!==w*h||![height,depth].every(x=>Number.isFinite(x)&&x>0))throw Error('Invalid glyph mask');const v=[],f=[],step=height/h,z=depth/2,at=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&mask[y*w+x]>0;function quad(a,b,c,d){let i=v.length;v.push(a,b,c,d);f.push([i,i+1,i+2],[i,i+2,i+3])}
for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!at(x,y))continue;const a=(x-w/2)*step,b=a+step,t=(h/2-y)*step,u=t-step;
quad([a,u,z],[b,u,z],[b,t,z],[a,t,z]);quad([b,u,-z],[a,u,-z],[a,t,-z],[b,t,-z]);
if(!at(x-1,y))quad([a,u,-z],[a,u,z],[a,t,z],[a,t,-z]);if(!at(x+1,y))quad([b,u,z],[b,u,-z],[b,t,-z],[b,t,z]);if(!at(x,y-1))quad([a,t,z],[b,t,z],[b,t,-z],[a,t,-z]);if(!at(x,y+1))quad([a,u,-z],[b,u,-z],[b,u,z],[a,u,z])}
if(!f.length)throw Error('Empty glyph mask');return geometry(v,f)}
const cache=new Map();
export function textMesh(text,{resolution=22,height=1,depth=.18,family='Arial, sans-serif',weight=900}={}){if(typeof text!=='string'||!text.trim()||text.length>64||!Number.isInteger(resolution)||resolution<8||resolution>64)throw Error('Invalid 3D text');const key=JSON.stringify([text,resolution,height,depth,family,weight]);if(cache.has(key))return cache.get(key);const c=document.createElement('canvas'),ctx=c.getContext('2d'),s=textStyle({size:resolution,family,weight});ctx.font=fontString(s);const w=Math.ceil(ctx.measureText(text).width)+4,h=Math.ceil(resolution*1.45);if(w*h>16384)throw Error('3D text mask too large');c.width=w;c.height=h;ctx.font=fontString(s);ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(text,2,h/2);const rgba=ctx.getImageData(0,0,w,h).data,mask=Uint8Array.from({length:w*h},(_,i)=>rgba[i*4+3]>=128?1:0);const mesh=extrudeMask(mask,w,h,{height,depth});if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,mesh);return mesh}
export function textModel(mesh,style={},transform={}){return {geometries:{text:mesh},textures:{},materials:{text:material(style)},nodes:[{id:'text',geometry:'text',material:'text',transform}]}}
