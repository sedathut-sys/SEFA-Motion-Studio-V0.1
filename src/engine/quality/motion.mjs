// Shared motion planning and camera-safe open studio sweep. No quality fallback.
import {loadModel} from '../3d/loader.mjs';
import {flatten,transformPoint,sub,cross,dot} from '../3d/transform.mjs';
import {cameraState} from '../3d/camera.mjs';
import {validateTracks} from '../animation.mjs';
import {validateTimeline} from '../timeline/project.mjs';
import {lightAt3D} from '../3d/lights.mjs';
const bounded=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const keys=(a,b,n)=>[{frame:0,value:a,ease:'smooth'},{frame:n-1,value:b,ease:'smooth'}];
export function animateSubject(model,{frames=60,yaw=.3,lift=0,id='motion-subject'}={}){
 if(!Number.isInteger(frames)||frames<2||frames>7200||!bounded(yaw,-Math.PI,Math.PI)||!bounded(lift,0,2)||typeof id!=='string'||!id)throw Error('Invalid subject motion');
 const m=structuredClone(model);loadModel(m);
 // Keep original local transforms/tracks and rotate the complete hierarchy together.
 m.nodes=[{id,tracks:{ry:keys(-yaw/2,yaw/2,frames),ty:[{frame:0,value:0,ease:'smooth'},{frame:Math.floor((frames-1)/2),value:lift,ease:'smooth'},{frame:frames-1,value:0,ease:'smooth'}].filter((v,i,a)=>!i||v.frame!==a[i-1].frame)},children:m.nodes}];
 loadModel(m);return m
}
export function animatedLighting(render,{frames=60,fillStart=.8,fillEnd=1.2,index=1}={}){
 if(!Number.isInteger(frames)||frames<2||frames>7200||!bounded(fillStart,0,2)||!bounded(fillEnd,0,2)||!Number.isInteger(index)||!render.lights?.[index])throw Error('Invalid light motion');
 const r=structuredClone(render),l=r.lights[index],v=l.intensity??1;if(l.tracks?.intensity)throw Error('Light already has intensity keys');
 l.tracks={...l.tracks,intensity:keys(v*fillStart,v*fillEnd,frames)};validateTracks(l.tracks);lightAt3D(l,0);lightAt3D(l,frames-1);return r
}
function rayTriangle(o,d,a,b,c,near,far){
 const e=sub(b,a),f=sub(c,a),p=cross(d,f),det=dot(e,p);
 // Same front-face orientation as Three; back faces are not coverage.
 if(det<1e-9)return false;const inv=1/det,t=sub(o,a),u=dot(t,p)*inv;if(u< -1e-8||u>1+1e-8)return false;
 const q=cross(t,e),v=dot(d,q)*inv;if(v< -1e-8||u+v>1+1e-8)return false;const depth=dot(f,q)*inv;return depth>=near&&depth<=far
}
export function studioCoverage(props,frames,{grid=5}={}){
 if(!Array.isArray(frames)||!frames.length||frames.length>7200||frames.some(f=>!Number.isInteger(f)||f<0)||!Number.isInteger(grid)||grid<2||grid>9)throw Error('Invalid coverage samples');
 const m=loadModel(props.model),w=props.render?.width??640,h=props.render?.height??360,aspect=w/h,misses=[];
 if(!bounded(aspect,.25,4))throw Error('Invalid aspect');
 for(const frame of frames){const c=cameraState(props.camera||{},frame,m.nodes),n=flatten(m.nodes,frame).find(n=>n.id==='env-floor');if(!n)throw Error('Missing studio floor');
 const g=m.geometries[n.geometry],vs=g.vertices.map(v=>transformPoint(n.world,v)),triangles=g.triangles.map(t=>t.map(i=>vs[i]));
 for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){const x=2*i/(grid-1)-1,y=2*j/(grid-1)-1,half=c.type==='orthographic'?c.orthoHeight/2/c.zoom:Math.tan(c.fov*Math.PI/360)/c.zoom;
 const shift=c.right.map((v,k)=>half*(x*aspect*v+y*c.up[k])),origin=c.type==='orthographic'?c.position.map((v,k)=>v+shift[k]):c.position,d=c.type==='orthographic'?c.forward:c.forward.map((v,k)=>v+shift[k]);
 if(!triangles.some(([a,b,z])=>rayTriangle(origin,d,a,b,z,c.near,c.far)))misses.push({frame,i,j})
 }}
 return {covered:misses.length===0,rays:frames.length*grid*grid,misses}
}
// Bounded attempts on a wider and taller open cyclorama; reject unsuitable orbits.
export function fitStudioSweep(props,frames){
 const p=structuredClone(props),n=p.model.nodes.find(n=>n.id==='env-floor'),g=p.model.geometries[n?.geometry];
 if(!n||g?.kind!=='cyclorama')throw Error('Expected studio cyclorama');
 const original=studioCoverage(p,frames);
 for(const args of [g.args,[54,32,6,18,24],[80,42,8,26,32],[100,60,10,40,40]]){
  g.args=[...args];const coverage=studioCoverage(p,frames);if(coverage.covered)return {props:p,original,coverage,args:[...args]}
 }
 throw Error('Studio sweep cannot cover requested camera; change camera or environment')
}
export function verifyMotionProject(p){validateTimeline(p);const assets=Object.values(p.assets).filter(a=>a.kind==='object'&&a.type==='model3d'&&(a.props.backend??p.renderBackend)==='blender');if(!assets.length||assets.some(a=>a.props.sourceHold!==undefined))throw Error('Motion requires actual Blender source frames, not holds');return p}
