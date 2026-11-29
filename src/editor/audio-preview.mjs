import {mixTimeline} from '../engine/timeline/audio.mjs';
// One audio clock for preview. Render/export remain independent of browser audio.
export function createAudioPreview({contextFactory=()=>new AudioContext()}={}){
 let ctx,source,analyser,buffer,project,token=0,anchor=0,offset=0;
 function stop(){token++;if(source){try{source.stop()}catch{}source.disconnect();source=null}analyser?.disconnect();analyser=null}
 async function start(p,frame){stop();const t=token;if(!p.audioTracks.some(x=>x.clips.length))return false;ctx??=contextFactory();await ctx.resume();if(t!==token)return false;
 if(project!==p){const m=mixTimeline(p);buffer=ctx.createBuffer(2,m.left.length,m.sampleRate);buffer.copyToChannel(m.left,0);buffer.copyToChannel(m.right,1);project=p}
 source=ctx.createBufferSource();source.buffer=buffer;analyser=ctx.createAnalyser();analyser.fftSize=256;source.connect(analyser);analyser.connect(ctx.destination);offset=frame/p.fps;anchor=ctx.currentTime+.025;source.start(anchor,offset);return true}
 function time(){return source?offset+Math.max(0,ctx.currentTime-anchor):null}
 function level(){if(!analyser)return 0;const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)}
 return {start,stop,time,level,async dispose(){stop();project=buffer=null;await ctx?.close();ctx=null}}
}
