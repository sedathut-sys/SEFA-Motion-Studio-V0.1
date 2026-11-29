import {random} from '../fx/emitter.mjs';
const palettes={
 tundra:{top:'#13273e',horizon:'#90b6cc',far:'#476b83',near:'#243f54',ground:'#142c40',glow:'#bce9ff'},
 desert:{top:'#331f34',horizon:'#e7a36a',far:'#8f5b57',near:'#55343e',ground:'#2d2029',glow:'#ffd39b'},
 neon:{top:'#110d27',horizon:'#513973',far:'#302b58',near:'#171d3a',ground:'#10182c',glow:'#8be8f5'}
};
export const environmentNames=Object.freeze(Object.keys(palettes));
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((x,i)=>Math.round(x+(b[i]-x)*Math.max(0,Math.min(1,t))));
export function environmentPlate(name,seed=1){
 if(!Object.hasOwn(palettes,name)||!Number.isInteger(seed))throw Error('Invalid environment');
 const c=Object.fromEntries(Object.entries(palettes[name]).map(([k,v])=>[k,rgb(v)])),width=192,height=108,pixels=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width,v=y/height,phase=seed*.37;
  let p=mix(c.top,c.horizon,v/.72);
  const sun=Math.hypot((u-.73)*1.78,v-.28),glow=Math.max(0,1-sun/.42)**3;p=mix(p,c.glow,glow*.55);
  if(name==='neon'&&v<.46&&random(seed,y*width+x,9)>.996)p=mix(p,c.glow,.7);
  const far=.56+.07*Math.sin(u*19+phase)+.038*Math.sin(u*47+.4+phase),near=.69+.05*Math.sin(u*12+1+phase)+.025*Math.sin(u*53+phase);
  if(v>far)p=mix(c.far,c.horizon,Math.max(0,.25-(v-far)*1.4));
  if(name==='neon'&&v>.47+(Math.floor(u*22)%3)*.08&&v<.76){const cell=Math.floor(u*22);if(cell%4!==1)p=c.near;if(cell%4!==1&&x%5===0&&y%6===0)p=mix(c.near,c.glow,.35)}
  if(v>near)p=c.near;
  if(v>.79)p=mix(c.near,c.ground,(v-.79)/.21);
  const grain=(random(seed,y*width+x,3)-.5)*3;pixels.push(...p.map(n=>Math.max(0,Math.min(255,Math.round(n+grain)))),255);
 }
 return {kind:'image',width,height,pixels};
}
export function atmosphere(name,duration,seed){
 if(!Object.hasOwn(palettes,name)||!Number.isFinite(duration)||duration<=0)throw Error('Invalid atmosphere');
 const preset=name==='tundra'?'snow':name==='desert'?'smoke':'rain';
 return {preset,options:{seed,start:0,end:duration,position:[0,0,0],overrides:preset==='smoke'?{spread:[230,20,20],rate:18,opacity:.25}:{spread:[360,130,30],rate:preset==='rain'?110:55,opacity:.65}},projection:{scale:1}};
}
