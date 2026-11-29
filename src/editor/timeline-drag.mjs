import {dragRange} from '../engine/editor/advanced.mjs';
// Pointer capture, temporary visual feedback, exactly one validated edit on release.
export function bindClipDrag(button,{project,ref,lane,onCommit,onError,onStart=()=>{}}){
 let drag=null,suppress=false;
 button.addEventListener('click',e=>{if(suppress){e.stopImmediatePropagation();e.preventDefault();suppress=false}},true);
 function clear(){if(!drag)return;const d=drag;drag=null;button.classList.remove('dragging');button.style.transform='';button.style.left=d.left;button.style.width=d.width;if(button.hasPointerCapture(d.id))button.releasePointerCapture(d.id)}
 button.addEventListener('pointerdown',e=>{if(e.button!==0)return;suppress=false;onStart();const mode=e.target.dataset.trim??'move';drag={id:e.pointerId,x:e.clientX,y:e.clientY,mode,p:project(),left:button.style.left,width:button.style.width,target:ref,delta:0,moved:false};button.setPointerCapture(e.pointerId)});
 button.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return;d.moved=true;button.classList.add('dragging');d.delta=Math.round((e.clientX-d.x)/lane.clientWidth*d.p.durationInFrames);let target=ref;if(d.mode==='move'){const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.lane');if(hit?.dataset.ref)try{target=JSON.parse(hit.dataset.ref)}catch{}}
 try{const range=dragRange(d.p,ref,d.mode,d.delta,target);d.target=target;d.valid=true;const scene=d.p.scenes.find(x=>x.id===ref.scene),offset=ref.track!==undefined?0:scene.start;button.style.left=(offset+range.start)/d.p.durationInFrames*100+'%';button.style.width=(range.end-range.start)/d.p.durationInFrames*100+'%'}catch{d.valid=false}});
 button.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;clear();if(!d.moved)return;suppress=true;if(!d.valid||d.p!==project()){onError(Error('Geçersiz taşıma veya proje değişti'));return}onCommit({type:'clip-drag',...ref,mode:d.mode,delta:d.delta,target:d.target})});
 button.addEventListener('pointercancel',clear);button.addEventListener('lostpointercapture',clear)
}
