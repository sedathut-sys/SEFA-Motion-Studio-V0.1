import {cinematicModel} from '../engine/quality/models.mjs';
import {cinematicCamera,environmentModel,lightingPreset} from '../engine/quality/environment.mjs';
import {applyStudioLook} from '../engine/quality/look.mjs';
import {validateTimeline} from '../engine/timeline/project.mjs';
export function cinematicProbe(backend,enhanced=false,outdoor=false){
 const model=cinematicModel(outdoor?'architectural-gate':'optical-module'),camera=cinematicCamera(model,{shot:'orbit',padding:outdoor?1.05:1.06,fov:36});
 const subject=structuredClone(model);
 if(!enhanced)for(const [k,g] of Object.entries(subject.geometries))if(g.kind==='roundedBox')subject.geometries[k]={kind:'box',args:g.args.slice(0,3)};
 const render={width:1280,height:720,shadows:true,...(enhanced?lightingPreset(outdoor?'daylight':'studio'):{environmentStrength:.7,lights:[{type:'ambient',intensity:.28,color:'#c2d9ff'},{type:'directional',direction:[-3,5,4],intensity:3.2,color:'#fff0d9'},{type:'directional',direction:[4,3,-3],intensity:2,color:'#92baff',castsShadow:false}]}),...(backend==='blender'?{blender:{samples:24}}:{})};
 if(outdoor)render.atmosphere={color:'#8497ad',near:5,far:29};
 const p={schemaVersion:1,id:outdoor?'three-outdoor':backend+'-'+(enhanced?'after':'before'),renderBackend:backend,width:1280,height:720,fps:30,durationInFrames:60,assets:{model:{kind:'object',type:'model3d',props:{backend,model:environmentModel(subject,{preset:enhanced?(outdoor?'daylight':'studio'):'plain',floorY:-1.15}),camera,render}}},scenes:[{id:'studio',start:0,end:60,background:outdoor?'#8497ad':'#141a26',layers:[{id:'model',clips:[{id:'model',asset:'model',start:0,end:60,base:{x:640,y:360}}]}]}],audioTracks:[]};
 const q=applyStudioLook(p,{finish:'satin'});for(const a of Object.values(q.assets))if(a.props.render?.studioLook)for(const m of Object.values(a.props.render.studioLook.materials))m.anisotropy=0;
 return validateTimeline(q)
}
