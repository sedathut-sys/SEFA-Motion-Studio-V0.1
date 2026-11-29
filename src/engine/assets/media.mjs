export const mediaLimits=Object.freeze({inputBytes:32*1048576,assetBytes:8*1048576,projectBytes:16*1048576,sourcePixels:8294400,imagePixels:2073600,videoSeconds:10,videoFps:12,audioSeconds:30,audioRate:48000});
const fail=m=>{throw Error(m)},int=Number.isSafeInteger;
export function bytesBase64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
export function base64Bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function checked(s,n){if(!int(n)||n<1||n>mediaLimits.assetBytes||typeof s!=='string'||s.length!==4*Math.ceil(n/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(s)||s.endsWith('=')!==(n%3!==0)||s.endsWith('==')!==(n%3===1))fail('Invalid media payload');return n}
export function mediaRasterBytes(a){if(!int(a.width)||!int(a.height)||a.width<1||a.height<1||a.width*a.height>mediaLimits.imagePixels||Object.hasOwn(a,'pixels'))fail('Invalid media raster');return checked(a.rgbaBase64,a.width*a.height*4)}
export function pcmBytes(a){const p=a.pcm;if(!p||p.sampleRate!==48000||!int(p.frames)||p.frames<1||p.frames>mediaLimits.audioSeconds*p.sampleRate||Object.hasOwn(a,'score'))fail('Invalid media PCM');return checked(p.stereoS16LE,p.frames*4)}
export function validateMediaBudget(assets){let total=0;for(const a of Object.values(assets)){if(a.kind==='image'&&Object.hasOwn(a,'rgbaBase64'))total+=mediaRasterBytes(a);if(a.kind==='sequence'){let n=0;for(const f of a.frames)if(Object.hasOwn(f,'rgbaBase64'))n+=mediaRasterBytes(f);if(n&&(n>mediaLimits.assetBytes||a.frames.length>120||a.frameRate!==12||a.frames.some(f=>!Object.hasOwn(f,'rgbaBase64'))))fail('Media sequence budget exceeded');total+=n}if(a.kind==='audio'&&Object.hasOwn(a,'pcm'))total+=pcmBytes(a);if(total>mediaLimits.projectBytes)fail('Project media budget exceeded')}return total}
export function audioDuration(a){return a.pcm?a.pcm.frames/a.pcm.sampleRate:a.score.duration}
export function mixPCM(a,sampleRate){pcmBytes(a);const p=a.pcm,b=base64Bytes(p.stereoS16LE),v=new DataView(b.buffer,b.byteOffset,b.byteLength),n=Math.round(p.frames*sampleRate/p.sampleRate),left=new Float32Array(n),right=new Float32Array(n);for(let i=0;i<n;i++){const t=i*p.sampleRate/sampleRate,j=Math.min(p.frames-1,Math.floor(t)),k=Math.min(p.frames-1,j+1),f=t-j;left[i]=(v.getInt16(j*4,true)*(1-f)+v.getInt16(k*4,true)*f)/32768;right[i]=(v.getInt16(j*4+2,true)*(1-f)+v.getInt16(k*4+2,true)*f)/32768}return {left,right,sampleRate}}
export function mediaType(name,b){const ext=name.toLowerCase().split('.').at(-1),at=(offset,s)=>[...s].every((c,i)=>b[offset+i]===c.charCodeAt(0)),has=(...v)=>v.every((x,i)=>b[i]===x);
 if(ext==='png'&&has(137,80,78,71,13,10,26,10))return 'image/png';
 if(['jpg','jpeg'].includes(ext)&&has(255,216,255))return 'image/jpeg';
 if(ext==='webp'&&at(0,'RIFF')&&at(8,'WEBP'))return 'image/webp';
 if(ext==='mp4'&&at(4,'ftyp'))return 'video/mp4';
 if(ext==='webm'&&has(26,69,223,163))return 'video/webm';
 if(ext==='wav'&&at(0,'RIFF')&&at(8,'WAVE'))return 'audio/wav';
 if(ext==='mp3'&&(at(0,'ID3')||b[0]===255&&(b[1]&224)===224))return 'audio/mpeg';
 if(ext==='ogg'&&at(0,'OggS'))return 'audio/ogg';
 fail('Unsupported or mismatched media format')
}
export function mediaSize(w,h,maxPixels){if(!int(w)||!int(h)||w<1||h<1||w*h>mediaLimits.sourcePixels||!int(maxPixels)||maxPixels<1)fail('Media dimensions exceed budget');const k=Math.min(1,Math.sqrt(maxPixels/(w*h)));return {width:Math.max(1,Math.floor(w*k)),height:Math.max(1,Math.floor(h*k))}}
