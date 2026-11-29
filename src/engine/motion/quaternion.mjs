export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const length=a=>Math.hypot(...a);
export function unit(a){const n=length(a);if(n<1e-10)throw Error('Zero vector');return scale(a,1/n)}
export const identityQ=()=>[0,0,0,1];
export function normalizeQ(q){if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite))throw Error('Invalid quaternion');return unit(q)}
export function multiplyQ(a,b){const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]}
export const inverseQ=q=>[-q[0],-q[1],-q[2],q[3]];
export function axisQ(axis,angle){const v=unit(axis),s=Math.sin(angle/2);return [...scale(v,s),Math.cos(angle/2)]}
export function eulerQ(x=0,y=0,z=0){return multiplyQ(multiplyQ(axisQ([0,0,1],z),axisQ([0,1,0],y)),axisQ([1,0,0],x))}
export function rotateQ(q,v){return multiplyQ(multiplyQ(q,[...v,0]),inverseQ(q)).slice(0,3)}
export function slerp(a,b,t){a=normalizeQ(a);b=normalizeQ(b);let d=dot(a,b);if(d<0){b=scale(b,-1);d=-d}d=Math.min(1,d);if(d>.9995)return normalizeQ(a.map((v,i)=>v+(b[i]-v)*t));const th=Math.acos(d),s=Math.sin(th);return normalizeQ(a.map((v,i)=>(Math.sin((1-t)*th)*v+Math.sin(t*th)*b[i])/s))}
export function fromTo(a,b){a=unit(a);b=unit(b);let d=dot(a,b);if(d>1-1e-9)return identityQ();if(d< -1+1e-9){const axis=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));return axisQ(axis,Math.PI)}return normalizeQ([...cross(a,b),1+d])}
