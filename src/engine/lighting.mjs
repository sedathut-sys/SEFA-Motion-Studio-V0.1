import {animate} from './animation.mjs';
import {clamp} from './timing.mjs';
export function lightAt(light={},frame){return animate({ambient:.35,x:0,y:0,radius:400,intensity:.6,color:'#ffffff',...light.base},light.tracks,frame)}
export function illumination(x,y,l){return clamp(l.ambient+l.intensity*Math.max(0,1-Math.hypot(x-l.x,y-l.y)/Math.max(1,l.radius)))}
export function drawLight(ctx,l){if(l.radius<=0||l.intensity<=0)return;ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=clamp(l.intensity);const g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,l.radius);g.addColorStop(0,l.color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(l.x-l.radius,l.y-l.radius,l.radius*2,l.radius*2);ctx.restore()}
