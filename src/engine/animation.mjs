import {sample,validateKeys} from './timing.mjs';
export function animate(base,tracks={},frame){const result={...base};for(const [key,keys] of Object.entries(tracks))result[key]=sample(keys,frame,base[key]);return result}
export function validateTracks(tracks={}){for(const keys of Object.values(tracks))validateKeys(keys)}
export const track=(...keys)=>keys.map(([frame,value,ease])=>({frame,value,...(ease?{ease}:{})}));
