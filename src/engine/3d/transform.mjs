import {animate} from '../animation.mjs';
export const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export function multiply(a,b){return Array.from({length:16},(_,i)=>{let row=Math.floor(i/4),col=i%4;return [0,1,2,3].reduce((s,k)=>s+a[row*4+k]*b[k*4+col],0)})}
export function transformPoint(m,v){return [0,1,2].map(i=>m[i*4]*v[0]+m[i*4+1]*v[1]+m[i*4+2]*v[2]+m[i*4+3])}
export function transformAt(node,frame){const t=animate({tx:0,ty:0,tz:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,...node.transform},node.tracks,frame);if(Object.values(t).some(v=>!Number.isFinite(v))||[t.sx,t.sy,t.sz].some(v=>v===0))throw Error('Invalid transform');return t}
export function matrix(t){const {tx=0,ty=0,tz=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1}=t;let a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);return [ [1,0,0,tx,0,1,0,ty,0,0,1,tz,0,0,0,1],[e,-f,0,0,f,e,0,0,0,0,1,0,0,0,0,1],[c,0,d,0,0,1,0,0,-d,0,c,0,0,0,0,1],[1,0,0,0,0,a,-b,0,0,b,a,0,0,0,0,1],[sx,0,0,0,0,sy,0,0,0,0,sz,0,0,0,0,1]].reduce(multiply)}
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function unit(v){const n=Math.hypot(...v);return n>1e-12?v.map(x=>x/n):[0,0,0]}
export function flatten(nodes,frame,parent=identity(),result=[]){for(const node of nodes){const world=multiply(parent,matrix(transformAt(node,frame)));if(node.geometry)result.push({id:node.id,geometry:node.geometry,material:node.material,world});flatten(node.children||[],frame,world,result)}return result}
