import {validateTimeline} from '../timeline/project.mjs';
import {backendId} from '../render/session.mjs';
const models=p=>Object.entries(p.assets).filter(([,a])=>a.kind==='object'&&a.type==='model3d');
export function previewSignature(p){return JSON.stringify([p.fps,p.renderBackend??null,p.commandGoal??null,models(p).map(([id,a])=>[id,a.props??{}])])}
export function reusePreparedProject(authored,previousAuthored,resolved){
 if(!previousAuthored||!resolved||previewSignature(authored)!==previewSignature(previousAuthored)||models(resolved).some(([,a])=>backendId(resolved,a.props)==='blender'))return null;
 const q=structuredClone(authored);
 for(const [id,a] of models(q)){if(!resolved.assets[id])return null;a.props=resolved.assets[id].props}
 if(resolved.renderBackend!==undefined)q.renderBackend=resolved.renderBackend;
 return validateTimeline(q)
}
// Last-frame cache: canvas is exclusively owned by caller. Invalidate on mutation,
// resize or project replacement. No extra framebuffer or lossy encoding.
export function createDrawCache(){let ctx=null,frame=-1,width=0,height=0,hits=0,draws=0;
 return {draw(c,f,render){if(c===ctx&&f===frame&&c.canvas.width===width&&c.canvas.height===height){hits++;return false}
 ctx=null;render(c,f);ctx=c;frame=f;width=c.canvas.width;height=c.canvas.height;draws++;return true},
 invalidate(){ctx=null;frame=-1},stats(){return {hits,draws}}}
}
