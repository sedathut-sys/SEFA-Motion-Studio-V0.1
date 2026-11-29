import {timelineRenderers,renderTimeline} from '../timeline/render.mjs';
import {validateTimeline} from '../timeline/project.mjs';
export const legacyBackend={id:'legacy',draw:timelineRenderers.model3d};
export function backendId(project,props={}){return props.backend??project.renderBackend??'legacy'}
export function createRenderSession(project,adapters=[]){
 validateTimeline(project);
 const map=new Map([['legacy',legacyBackend]]);
 for(const a of adapters){if(!a||typeof a.id!=='string'||typeof a.draw!=='function'||map.has(a.id))throw Error('Invalid or duplicate render backend');map.set(a.id,a)}
 const resolve=props=>{const name=backendId(project,props),a=map.get(name);if(!a)throw Error('Unavailable render backend: '+name);return a};
 resolve({});
 const assets=Object.values(project.assets).filter(a=>a.kind==='object'&&a.type==='model3d');
 for(const a of assets){const b=resolve(a.props);if(a.props?.glbBase64&&b.id==='legacy')throw Error('GLB requires a supporting backend')}
 let current=project;
 let ready=false,disposed=false,pending=null;
 function release(){if(disposed)return;disposed=true;for(const a of map.values())a.dispose?.()}
 const registry={...timelineRenderers,model3d(ctx,props,env){resolve(props).draw(ctx,props,env)}};
 return {prepare(){if(disposed)throw Error('Disposed render session');return pending??=(async()=>{try{for(const a of assets){if(disposed)throw Error('Disposed during prepare');const b=resolve(a.props);await b.prepare?.(a.props)}if(disposed)throw Error('Disposed during prepare');ready=true}catch(e){release();throw e}})()},
 draw(ctx,frame){if(!ready||disposed)throw Error('Render session not ready');renderTimeline(ctx,current,frame,registry)},
 replaceProject(next){if(!ready||disposed)throw Error('Render session not ready');validateTimeline(next);const nextAssets=Object.values(next.assets).filter(a=>a.kind==='object'&&a.type==='model3d');if(next.fps!==current.fps||next.renderBackend!==current.renderBackend||nextAssets.length!==assets.length||nextAssets.some((a,i)=>a.props!==assets[i].props||resolve(a.props).id==='blender'))throw Error('Prepared model set changed');current=next;},
 dispose:release,
 backendFor:props=>resolve(props).id};
}
