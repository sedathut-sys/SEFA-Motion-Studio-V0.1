import {validateProject} from '../engine/scene.mjs';
import {effectPreset} from '../engine/fx/presets.mjs';
import {fxRenderers,drawParticles} from '../engine/fx/render.mjs';
import {evaluateEmitters} from '../engine/fx/emitter.mjs';
const panels=[
{label:'01 / FIRE + SMOKE',effects:[effectPreset('smoke',{seed:3,position:[0,8,0]}),effectPreset('fire',{seed:5})].flat(),x:160,y:90,origin:[0,55]},
{label:'02 / SPARKS + BLAST',effects:[effectPreset('sparks',{seed:7}),effectPreset('explosion',{id:'blast-a',seed:11,start:.7,end:.7,position:[0,45,0]}),effectPreset('explosion',{id:'blast-b',seed:13,start:2.5,end:2.5,position:[0,45,0]})].flat(),x:480,y:90,origin:[0,53]},
{label:'03 / RAIN + SNOW',effects:[effectPreset('rain',{seed:17,position:[-67,42,0],overrides:{spread:[56,4,15]}}),effectPreset('snow',{seed:19,position:[67,42,0],overrides:{spread:[56,4,15]}})].flat(),x:160,y:270,origin:[0,-14]},
{label:'04 / ENERGY',effects:effectPreset('energy',{seed:23}),x:480,y:270,origin:[0,0]}];
export const fxProbe=validateProject({id:'FxProbe',width:640,height:360,fps:30,durationInFrames:120,scenes:[{id:'fx-lab',start:0,end:120,background:'#0a101b',objects:panels.map((p,i)=>({id:'panel-'+i,type:'fxPanel',base:{x:p.x,y:p.y},props:p}))}]});
export const probeFxRenderers={...fxRenderers,fxPanel(ctx,p,e){ctx.save();ctx.fillStyle='#111c2c';ctx.fillRect(-155,-85,310,170);ctx.strokeStyle='#30465c';ctx.lineWidth=1;ctx.strokeRect(-155,-85,310,170);ctx.beginPath();ctx.rect(-148,-54,296,133);ctx.clip();ctx.translate(...p.origin);if(p.label.includes('SPARKS')){ctx.strokeStyle='#657585';ctx.beginPath();ctx.moveTo(-140,0);ctx.lineTo(140,0);ctx.stroke()}drawParticles(ctx,evaluateEmitters(p.effects,e.local/e.time.fps));ctx.restore();ctx.fillStyle='#c6d9e9';ctx.font='600 12px Arial';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(p.label,-141,-69)}};
export {panels};
