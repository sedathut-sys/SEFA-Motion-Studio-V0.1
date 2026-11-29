import {cameraState} from '../3d/camera.mjs';
export const adFormats=Object.freeze({wide:Object.freeze({width:1280,height:720}),portrait:Object.freeze({width:720,height:1280}),square:Object.freeze({width:1080,height:1080})});
const recipes={
 hook:{layout:'headline',weight:1,shot:null,cue:'whoosh'},
 hero:{layout:'showcase',weight:2,shot:'orbit',cue:'chime'},
 detail:{layout:'showcase',weight:1.5,shot:'dolly',cue:null},
 benefit:{layout:'headline',weight:1,shot:null,cue:null},
 offer:{layout:'showcase',weight:1.5,shot:'reveal',cue:'chime'},
 cta:{layout:'brand',weight:1,shot:null,cue:'chime'}
};
const shots={
 orbit:{azimuth:[-.28,.55],radius:[1.05,1],elevation:[.24,.24],fov:[38,38]},
 dolly:{azimuth:[.40,.25],radius:[1.08,.86],elevation:[.25,.18],fov:[37,34]},
 reveal:{azimuth:[-.65,.15],radius:[1.13,.96],elevation:[.18,.26],fov:[42,37]},
 static:{azimuth:[.27,.27],radius:[1,1],elevation:[.24,.24],fov:[38,38]}
};
export const adBlocks=()=>JSON.parse(JSON.stringify(recipes));
export const shotNames=Object.freeze(Object.keys(shots));
export function shotCamera(name,frames,{radius=7.5,targetY=.2,targetX=0,targetZ=0}={}){
 if(!Object.hasOwn(shots,name)||!Number.isInteger(frames)||frames<2||!Number.isFinite(radius)||radius<2||radius>60||![targetX,targetY,targetZ].every(x=>Number.isFinite(x)&&Math.abs(x)<=10))throw Error('Invalid ad camera');
 const s=shots[name],tracks={};
 for(const [k,[a,b]] of Object.entries(s))tracks[k]=[{frame:0,value:k==='radius'?a*radius:a},{frame:frames-1,value:k==='radius'?b*radius:b,ease:'smooth'}];
 const c={orbit:true,base:{radius,tx:targetX,ty:targetY,tz:targetZ,near:.1,far:200},tracks};
 cameraState(c,0);cameraState(c,frames-1);return c;
}
