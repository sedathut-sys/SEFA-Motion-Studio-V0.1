import {animate} from './animation.mjs';
export function cameraAt(camera={},frame){const c=animate({x:0,y:0,zoom:1,rotation:0,...camera.base},camera.tracks,frame);if(!Number.isFinite(c.zoom)||c.zoom<=0)throw Error('Camera zoom must be positive');return c}
export function applyCamera(ctx,c,w,h){ctx.translate(w/2,h/2);ctx.scale(c.zoom,c.zoom);ctx.rotate(-c.rotation);ctx.translate(-w/2-c.x,-h/2-c.y)}
export function projectPoint(p,c,w,h){const x=p.x-w/2-c.x,y=p.y-h/2-c.y,a=-c.rotation;return {x:w/2+c.zoom*(x*Math.cos(a)-y*Math.sin(a)),y:h/2+c.zoom*(x*Math.sin(a)+y*Math.cos(a))}}
