import {animate} from '../animation.mjs';
import {color} from './material.mjs';
import {dot,unit,sub} from './transform.mjs';
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const linearColor=h=>color(h).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
export function encodeColor(v){return v.map(x=>{x=clamp(x);return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055))})}
export function lightAt3D(spec,frame=0){
 const {type='directional',color:hex='#ffffff',direction=[-1,2,1],position=[0,2,2],intensity=1,range=8,castsShadow=true,...rest}=spec;
 if(!['ambient','directional','point'].includes(type)||!finite3(direction)||!finite3(position))throw Error('Invalid light');
 const b=animate({intensity,x:position[0],y:position[1],z:position[2],dx:direction[0],dy:direction[1],dz:direction[2],range},rest.tracks||{},frame);
 if(Object.values(b).some(v=>!Number.isFinite(v))||b.intensity<0||b.range<=0||type==='directional'&&Math.hypot(b.dx,b.dy,b.dz)<1e-9)throw Error('Invalid light values');
 return {type,color:linearColor(hex),intensity:b.intensity,range:b.range,position:[b.x,b.y,b.z],direction:unit([b.dx,b.dy,b.dz]),castsShadow:!!castsShadow};
}
export function sampleLight(l,p){
 if(l.type==='ambient')return {rgb:l.color.map(c=>c*l.intensity),direction:null,maxDistance:Infinity};
 if(l.type==='directional')return {rgb:l.color.map(c=>c*l.intensity),direction:l.direction,maxDistance:Infinity};
 const d=sub(l.position,p),dist=Math.hypot(...d);
 if(dist<1e-8||dist>=l.range)return {rgb:[0,0,0],direction:[0,1,0],maxDistance:dist};
 const fade=clamp(1-(dist/l.range)**4)**2,attenuation=fade/(1+dist*dist);
 return {rgb:l.color.map(c=>c*l.intensity*attenuation),direction:unit(d),maxDistance:dist};
}
export function reflect(i,n){const d=2*dot(i,n);return i.map((v,k)=>v-d*n[k])}
export function fresnelSchlick(cos,f0){return f0.map(x=>x+(1-x)*(1-clamp(cos))**5)}
// Analytic studio environment approximation, not a traced scene reflection.
export function environment(direction){const y=clamp(direction[1]*.5+.5),strip=Math.exp(-((direction[0]+.48)**2)*32)*clamp(direction[1]+.4);return [(.035+.18*y+strip*.85),(.045+.22*y+strip*.92),(.07+.28*y+strip)]}
export function shadeSurface({material:m,base,n,p,eye,lights,visibility=()=>1,environmentStrength=.5}){
 const N=unit(n),V=unit(sub(eye,p)),nv=Math.max(.001,dot(N,V)),metal=m.metallic,rough=Math.max(.08,m.roughness),a2=rough**4;
 const f0=base.map(x=>.04*(1-metal)+x*metal),out=base.map(x=>x*m.emissive);
 for(const l of lights){const s=sampleLight(l,p);if(l.type==='ambient'){for(let k=0;k<3;k++)out[k]+=base[k]*s.rgb[k]*(1-.65*metal);continue}
 const L=s.direction,nl=Math.max(0,dot(N,L));if(nl<=0||s.rgb.every(x=>x===0))continue;
 const H=unit(L.map((x,i)=>x+V[i])),nh=Math.max(0,dot(N,H)),vh=Math.max(0,dot(V,H)),F=fresnelSchlick(vh,f0);
 const D=a2/(Math.PI*(nh*nh*(a2-1)+1)**2),k=(rough+1)**2/8,G=(nv/(nv*(1-k)+k))*(nl/(nl*(1-k)+k));
 const vis=l.castsShadow?visibility(L,s.maxDistance):1;
 for(let j=0;j<3;j++){const diff=(1-F[j])*(1-metal)*base[j]/Math.PI,spec=F[j]*D*G/(4*nv*nl+.00001);out[j]+=(diff+spec)*s.rgb[j]*nl*vis}
 }
 const R=reflect(V.map(x=>-x),N),env=environment(R),F=fresnelSchlick(nv,f0);
 for(let i=0;i<3;i++)out[i]+=env[i]*F[i]*environmentStrength*(1-.65*rough);
 return out.map(x=>Math.max(0,x));
}
