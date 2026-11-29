import {animate} from './animation.mjs';
import {clamp} from './timing.mjs';
import {illumination} from './lighting.mjs';
export function objectAt(node,frame){return animate({x:0,y:0,scale:1,rotation:0,opacity:1,z:0,...node.base},node.tracks,frame)}
export function drawObject(ctx,node,state,env,registry){const renderer=registry[node.type];if(typeof renderer!=='function')throw Error('Unknown object: '+node.type);ctx.save();try{ctx.translate(state.x,state.y);ctx.rotate(state.rotation);ctx.scale(state.scale,state.scale);ctx.globalAlpha=clamp(state.opacity);renderer(ctx,node.props||{},{...env,state,brightness:illumination(state.x,state.y,env.light)})}finally{ctx.restore()}}
export const primitives=Object.freeze({
 rect(ctx,p,e){ctx.fillStyle=p.color||'#ffffff';ctx.fillRect(-(p.width||80)/2,-(p.height||80)/2,p.width||80,p.height||80)},
 circle(ctx,p,e){ctx.fillStyle=p.color||'#ffffff';ctx.beginPath();ctx.arc(0,0,p.radius||40,0,Math.PI*2);ctx.fill()},
 text(ctx,p,e){ctx.font=(p.weight||700)+' '+(p.size||32)+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=p.color||'#ffffff';ctx.fillText(p.text||'',0,0)},
});
