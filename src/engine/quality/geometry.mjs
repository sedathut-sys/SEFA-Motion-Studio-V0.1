// Analytic rounded box and torus with explicit seam-continuous normals.
const valid=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mesh=()=>({vertices:[],triangles:[],uvs:[],normals:[]});
function grid(g,nu,nv,sample){const start=g.vertices.length;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [p,n]=sample(i,j);g.vertices.push(p);g.normals.push(n);g.uvs.push([i/nu,j/nv])}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=start+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;g.triangles.push([a,b,d],[a,d,c])}return g}
export function roundedBox(w=1,h=1,d=1,r=.1,segments=4){
 if(![w,h,d].every(v=>valid(v,.001,200))||!valid(r,.0001,Math.min(w,h,d)*.499)||!Number.isInteger(segments)||segments<1||segments>12)throw Error('Invalid rounded box');
 const half=[w/2,h/2,d/2],inner=half.map(v=>v-r),g=mesh(),n=2*segments+1;
 const coord=(a,i)=>i<=segments?-half[a]+r*i/segments:i===segments+1?inner[a]:inner[a]+r*(i-segments-1)/segments;
 for(const [a,u,v,sign] of [[0,1,2,1],[0,2,1,-1],[1,2,0,1],[1,0,2,-1],[2,0,1,1],[2,1,0,-1]])grid(g,n,n,(i,j)=>{
  const p=[0,0,0];p[a]=sign*half[a];p[u]=coord(u,i);p[v]=coord(v,j);const q=p.map((x,k)=>clamp(x,-inner[k],inner[k])),normal=norm(p.map((x,k)=>x-q[k]));return [q.map((x,k)=>x+r*normal[k]),normal]
 });
 return g
}
export function torus(radius=1,tube=.1,radial=48,section=12){
 if(!valid(radius,.001,100)||!valid(tube,.0001,radius*.95)||!Number.isInteger(radial)||radial<8||radial>96||!Number.isInteger(section)||section<4||section>32)throw Error('Invalid torus');
 return grid(mesh(),section,radial,(i,j)=>{const a=2*Math.PI*j/radial,b=2*Math.PI*i/section,c=Math.cos(a),s=Math.sin(a),q=Math.cos(b),y=Math.sin(b);return [[(radius+tube*q)*c,tube*y,(radius+tube*q)*s],[q*c,y,q*s]]})
}
// Smooth studio sweep, open at front; inward normal is upward then toward camera.
export function cyclorama(width=36,depth=24,radius=5,height=12,segments=24){
 if(!valid(width,4,100)||!valid(depth,4,100)||!valid(radius,.5,Math.min(depth/2,height))||!valid(height,radius+.01,50)||!Number.isInteger(segments)||segments<4||segments>64)throw Error('Invalid cyclorama');
 const back=-depth/2+radius,profile=[[depth/2,0,0,1]];
 profile.push([back,0,0,1]);
 for(let i=1;i<=segments;i++){const a=i/segments*Math.PI/2;profile.push([back-radius*Math.sin(a),radius*(1-Math.cos(a)),Math.sin(a),Math.cos(a)])}
 profile.push([-depth/2,height,1,0]);
 return grid(mesh(),1,profile.length-1,(i,j)=>{const [z,y,nz,ny]=profile[j];return [[(i-.5)*width,y,z],[0,ny,nz]]})
}
