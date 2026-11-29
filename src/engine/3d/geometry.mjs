import {roundedBox,torus,cyclorama} from '../quality/geometry.mjs';
const finiteVec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
export function geometry(vertices,triangles,uvs=null){
 if(!Array.isArray(vertices)||vertices.length<3||!vertices.every(v=>finiteVec(v,3)))throw Error('Invalid vertices');
 if(!Array.isArray(triangles)||!triangles.length||!triangles.every(t=>Array.isArray(t)&&t.length===3&&new Set(t).size===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<vertices.length)))throw Error('Invalid triangles');
 if(uvs!==null&&(!Array.isArray(uvs)||uvs.length!==vertices.length||!uvs.every(v=>finiteVec(v,2))))throw Error('Invalid UVs');
 return {vertices,triangles,uvs};
}
function builder(){const v=[],f=[],uv=[];return {quad(a,b,c,d){const i=v.length;v.push(a,b,c,d);uv.push([0,0],[1,0],[1,1],[0,1]);f.push([i,i+1,i+2],[i,i+2,i+3])},triangle(a,b,c,t=[[0,0],[1,0],[.5,1]]){const i=v.length;v.push(a,b,c);uv.push(...t);f.push([i,i+1,i+2])},finish(){return geometry(v,f,uv)}}}
const positive=(...v)=>{if(v.some(x=>!Number.isFinite(x)||x<=0))throw Error('Invalid geometry dimensions')};
export function box(w=1,h=1,d=1){positive(w,h,d);const b=builder(),x=w/2,y=h/2,z=d/2;
 b.quad([-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]);b.quad([x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]);
 b.quad([x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]);b.quad([-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]);
 b.quad([-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]);b.quad([-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]);return b.finish()}
export function plane(w=1,h=1){positive(w,h);let b=builder();b.quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]);return b.finish()}
function segments(n,min,max){if(!Number.isInteger(n)||n<min||n>max)throw Error('Invalid segment count')}
export function cylinder(radius=1,height=1,n=24){positive(radius,height);segments(n,3,96);let b=builder(),p=(a,y)=>[radius*Math.cos(a),y,radius*Math.sin(a)];for(let i=0;i<n;i++){let a=i*2*Math.PI/n,z=(i+1)*2*Math.PI/n,l=-height/2,h=height/2;b.quad(p(z,l),p(a,l),p(a,h),p(z,h));b.triangle([0,h,0],p(z,h),p(a,h));b.triangle([0,l,0],p(a,l),p(z,l))}return b.finish()}
export function sphere(r=1,lon=24,lat=12){positive(r);segments(lon,3,96);segments(lat,2,64);let b=builder(),p=(i,j)=>{let a=i*2*Math.PI/lon,t=j*Math.PI/lat;return [r*Math.sin(t)*Math.cos(a),r*Math.cos(t),r*Math.sin(t)*Math.sin(a)]};for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){let a=p(i,j),c=p(i+1,j+1),d=p(i,j+1),e=p(i+1,j);if(j>0)b.triangle(a,e,c,[[i/lon,1-j/lat],[(i+1)/lon,1-j/lat],[(i+1)/lon,1-(j+1)/lat]]);if(j<lat-1)b.triangle(a,c,d,[[i/lon,1-j/lat],[(i+1)/lon,1-(j+1)/lat],[i/lon,1-(j+1)/lat]])}return b.finish()}
export const primitives3D={box,plane,cylinder,sphere,roundedBox,torus,cyclorama};
