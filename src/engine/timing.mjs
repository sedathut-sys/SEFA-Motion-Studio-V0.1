export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const easing=Object.freeze({linear:t=>t,smooth:t=>t*t*(3-2*t),out:t=>1-(1-t)**3,in:t=>t*t*t});
export function clock(frame,fps){if(!Number.isInteger(frame)||frame<0||!Number.isFinite(fps)||fps<=0)throw Error('Invalid clock');return {frame,fps,seconds:frame/fps}}
export function sample(keys,frame,fallback){if(!keys||!keys.length)return fallback;if(frame<=keys[0].frame)return keys[0].value;for(let i=1;i<keys.length;i++){const a=keys[i-1],b=keys[i];if(frame<=b.frame){const u=(easing[b.ease||'linear']||easing.linear)(clamp((frame-a.frame)/(b.frame-a.frame)));return a.value+(b.value-a.value)*u}}return keys.at(-1).value}
export function validateKeys(keys){if(!Array.isArray(keys)||!keys.length)throw Error('Empty track');let prev=-1;for(const k of keys){if(!Number.isInteger(k.frame)||k.frame<0||k.frame<=prev||!Number.isFinite(k.value)||!(k.ease===undefined||k.ease in easing))throw Error('Invalid keyframe');prev=k.frame}}
