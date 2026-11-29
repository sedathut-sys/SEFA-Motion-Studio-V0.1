import {flatten,transformPoint,sub,cross,dot,unit} from './transform.mjs';
import {linearColor,encodeColor,lightAt3D,shadeSurface} from './lights.mjs';
import {buildBVH,shadowVisibility} from './shadows.mjs';
import {worldToView,projectView,clipCamera} from './camera.mjs';
import {applyDepthOfField,dissolveBuffers} from './focus.mjs';
export function worldTriangles(model,frame){const out=[];for(const node of flatten(model.nodes,frame)){const g=model.geometries[node.geometry],m=model.materials[node.material],vertices=g.vertices.map(v=>transformPoint(node.world,v));for(const idx of g.triangles){const p=idx.map(i=>vertices[i]),n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));if(dot(n,n)<.5)continue;out.push({p,n,center:p[0].map((_,j)=>(p[0][j]+p[1][j]+p[2][j])/3),m,uv:g.uvs?idx.map(i=>g.uvs[i]):null,texture:m.texture?model.textures[m.texture]:null})}}return out}
export function createBuffer(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>4000000)throw Error('Invalid buffer size');const depth=new Float32Array(w*h);depth.fill(Infinity);return {w,h,depth,rgba:new Uint8ClampedArray(w*h*4)}}
export function writePixel(b,x,y,z,rgb){if(x<0||y<0||x>=b.w||y>=b.h||!Number.isFinite(z)||z<=0)return false;const i=y*b.w+x;if(z>=b.depth[i])return false;b.depth[i]=z;b.rgba.set([...rgb,255],i*4);return true}
const edge=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0]);
function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
// Clip a triangle against the near plane, interpolating world position and UV.
export function clipNear(tri,distance,near){let v=tri.p.map((p,i)=>({p,uv:tri.uv?.[i]||[0,0]})),out=[];const depth=a=>distance-a.p[2];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],da=depth(a),db=depth(b),ia=da>=near,ib=db>=near;if(ia)out.push(a);if(ia!==ib){const t=(near-da)/(db-da);out.push({p:mix(a.p,b.p,t),uv:mix(a.uv,b.uv,t)})}}let pieces=[];for(let i=1;i<out.length-1;i++)pieces.push([out[0],out[i],out[i+1]]);return pieces}
export function barycentricPerspective(weights,depths){const q=weights.map((v,i)=>v/depths[i]),sum=q.reduce((a,b)=>a+b,0);return {depth:1/sum,weights:q.map(v=>v/sum)}}
export function sampleTexture(t,uv){const u=uv[0]-Math.floor(uv[0]),v=uv[1]-Math.floor(uv[1]),x=Math.floor(u*t.cells),y=Math.floor(v*t.cells);return linearColor(t.colors[(t.kind==='stripes'?x:x+y)%2])}
export function rasterize(model,frame,{width=320,height=180,distance=7,focal=220,near=.15,lights=[],environmentStrength=.6,shadows=true,camera=null}={}){
 const buffer=createBuffer(width,height),triangles=worldTriangles(model,frame),bvh=shadows?buildBVH(triangles):null,active=lights.map(l=>lightAt3D(l,frame)),eye=camera?camera.position:[0,0,distance];
 const project=p=>camera?projectView(worldToView(p,camera),camera,width,height):[width/2+p[0]*focal/(distance-p[2]),height/2-p[1]*focal/(distance-p[2]),distance-p[2]];
 // Visibility pass first; expensive shading only for the closest visible surface.
 const hit=new Int32Array(width*height);hit.fill(-1);const weights=new Float32Array(width*height*2),pieces=[];
 for(const tri of triangles){if(dot(tri.n,camera?.type==='orthographic'?camera.forward.map(x=>-x):sub(eye,tri.center))<=0)continue;for(const v of (camera?clipCamera(tri,camera):clipNear(tri,distance,near))){
 const screen=v.map(a=>project(a.p)),[a,b,c]=screen,area=edge(a,b,c[0],c[1]);if(Math.abs(area)<1e-8)continue;
 const index=pieces.length;pieces.push({tri,v,base:linearColor(tri.m.baseColor)});
 const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const A=edge(b,c,x+.5,y+.5)/area,B=edge(c,a,x+.5,y+.5)/area,C=1-A-B;if(Math.min(A,B,C)<-1e-6)continue;const ortho=camera?.type==='orthographic',q=A/a[2]+B/b[2]+C/c[2],z=ortho?A*a[2]+B*b[2]+C*c[2]:1/q,i=y*width+x;if(z>=buffer.depth[i])continue;buffer.depth[i]=z;hit[i]=index;weights[i*2]=ortho?A:A/a[2]/q;weights[i*2+1]=ortho?B:B/b[2]/q}
 }}
 for(let i=0;i<hit.length;i++){if(hit[i]<0)continue;const {tri,v,base}=pieces[hit[i]],a=weights[i*2],b=weights[i*2+1],c=1-a-b,p=v[0].p.map((x,j)=>x*a+v[1].p[j]*b+v[2].p[j]*c),uv=v[0].uv.map((x,j)=>x*a+v[1].uv[j]*b+v[2].uv[j]*c);
 const surface=tri.texture&&tri.uv?sampleTexture(tri.texture,uv):base;
 const rgb=shadeSurface({material:tri.m,base:surface,n:tri.n,p,eye:camera?.type==='orthographic'?p.map((v,j)=>v-camera.forward[j]*100):eye,lights:active,environmentStrength,visibility:(d,max)=>shadows?shadowVisibility(bvh,p,tri.n,d,max,tri):1});
 const mapped=rgb.map(x=>x/(1+x));buffer.rgba.set([...encodeColor(mapped),255],i*4)}
 return camera?applyDepthOfField(buffer,camera):buffer
}
const canvases=new Map();
function drawBuffer(ctx,b){const key=b.w+'x'+b.h;let canvas=canvases.get(key);if(!canvas){canvas=document.createElement('canvas');canvas.width=b.w;canvas.height=b.h;canvases.set(key,canvas)}const c=canvas.getContext('2d'),im=c.createImageData(b.w,b.h);im.data.set(b.rgba);c.putImageData(im,0,0);ctx.drawImage(canvas,-b.w/2,-b.h/2)}

export function drawRasterModel(ctx,model,frame,options={}){drawBuffer(ctx,rasterize(model,frame,options))}
export function renderCameraSequence(model,frame,shot,options={}){const b=rasterize(model,frame,{...options,camera:shot.current});if(!shot.previous||shot.mix>=1)return b;return dissolveBuffers(rasterize(model,frame,{...options,camera:shot.previous}),b,shot.mix)}
export function drawCameraSequence(ctx,model,frame,shot,options={}){drawBuffer(ctx,renderCameraSequence(model,frame,shot,options))}
