const TAU=2*Math.PI;
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function noise(seed,index){let x=(seed|0)^Math.imul(index+1,0x9e3779b1);x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/2147483648-1}
export function midiHz(n){return 440*2**((n-69)/12)}
export function envelope(t,d,attack=.008,release=.08){if(t<0||t>=d)return 0;return Math.min(1,attack?t/attack:1,release?(d-t)/release:1)}
export const effectNames=Object.freeze(['kick','snare','hat','impact','whoosh','chime','riser']);
export function synthSample(kind,t,d,f=220,seed=1,index=0){if(t<0||t>=d)return 0;const n=noise(seed,index),u=t/d,env=envelope(t,d,.004,Math.min(.08,d*.3));switch(kind){
case 'bass':return env*(.72*Math.sin(TAU*f*t)+.18*Math.sin(TAU*f*2*t)+.08*Math.sin(TAU*f*3*t));
case 'lead':return env*(.65*Math.sin(TAU*f*t+.15*Math.sin(TAU*4*t))+.18*Math.sin(TAU*f*2*t)+.08*Math.sin(TAU*f*3*t));
case 'pad':return envelope(t,d,.15,.2)*(.48*Math.sin(TAU*f*t)+.26*Math.sin(TAU*f*1.003*t)+.12*Math.sin(TAU*f*2*t));
case 'kick':return env*Math.exp(-t*12)*Math.sin(TAU*(48*t+4*(1-Math.exp(-t*30))));
case 'snare':return env*Math.exp(-t*15)*(.77*n+.23*Math.sin(TAU*175*t));
case 'hat':return env*Math.exp(-t*35)*(.65*n+.35*Math.sin(TAU*7311*t)*Math.sin(TAU*5123*t));
case 'impact':return env*Math.exp(-t*5)*(.55*Math.sin(TAU*(43*t+3*(1-Math.exp(-t*18))))+.4*n*Math.exp(-t*10));
case 'whoosh':return env*Math.sin(Math.PI*u)*(.57*n+.22*Math.sin(TAU*(120*t+350*t*u)));
case 'chime':return env*Math.exp(-t*3)*(.6*Math.sin(TAU*f*t)+.26*Math.sin(TAU*f*2.01*t)+.1*Math.sin(TAU*f*3.97*t));
case 'riser':return env*u*(.4*n+.48*Math.sin(TAU*(85*t+500*t*u)));
default:throw Error('Unknown synthesizer '+kind)}}
export const synthKinds=Object.freeze(['bass','lead','pad',...effectNames]);
