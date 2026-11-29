import {adFormats} from '../ads/choreography.mjs';
import {graphemes} from '../type/layout.mjs';
const finite=x=>Number.isFinite(x),rect=(x,y,width,height)=>({x,y,width,height});
export const safeProfiles=Object.freeze({
 portrait:Object.freeze({left:.08,right:.19,top:.12,bottom:.22}),
 square:Object.freeze({left:.08,right:.08,top:.09,bottom:.12}),
 wide:Object.freeze({left:.065,right:.065,top:.09,bottom:.10})
});
export function safeArea(format,override={}){
 if(!Object.hasOwn(adFormats,format)||!override||Array.isArray(override)||Object.keys(override).some(k=>!Object.hasOwn(safeProfiles[format],k)))throw Error('Invalid safe area');
 const {width:w,height:h}=adFormats[format],m={...safeProfiles[format],...override};
 if(Object.values(m).some(x=>!finite(x)||x<0||x>.35)||m.left+m.right>.55||m.top+m.bottom>.55)throw Error('Invalid safe margins');
 const x=Math.ceil(w*m.left),y=Math.ceil(h*m.top);return rect(x,y,w-x-Math.ceil(w*m.right),h-y-Math.ceil(h*m.bottom));
}
export function inside(r,b){return r.width>=0&&r.height>=0&&r.x>=b.x-1e-7&&r.y>=b.y-1e-7&&r.x+r.width<=b.x+b.width+1e-7&&r.y+r.height<=b.y+b.height+1e-7}
export function splitLayout(b){
 const gap=Math.round(Math.min(b.width,b.height)*.035),head=Math.floor(b.height*.18),foot=Math.floor(b.height*.13);
 return {header:rect(b.x,b.y,b.width,head),body:rect(b.x,b.y+head+gap,b.width,b.height-head-foot-2*gap),footer:rect(b.x,b.y+b.height-foot,b.width,foot),gap};
}
export function cardGrid(b,count,{columns=1,gap=12}={}){
 if(!Number.isInteger(count)||count<1||count>6||![1,2,3].includes(columns)||!finite(gap)||gap<0)throw Error('Invalid card grid');
 columns=Math.min(columns,count);const rows=Math.ceil(count/columns),w=(b.width-gap*(columns-1))/columns,h=(b.height-gap*(rows-1))/rows;
 if(w<80||h<45)throw Error('Cards do not fit safe area');
 return Array.from({length:count},(_,i)=>rect(b.x+(i%columns)*(w+gap),b.y+Math.floor(i/columns)*(h+gap),w,h));
}
export function fitText(text,b,{max=48,min=12,lines=2}={}){
 if(typeof text!=='string'||!text.trim()||![max,min,lines].every(finite)||max<min||min<1||!Number.isInteger(lines)||lines<1||lines>3)throw Error('Invalid text fit');
 const words=text.trim().split(/\s+/u);
 for(let size=Math.floor(max);size>=min;size--){
  const cap=Math.floor(b.width/(size*1.12)),out=[];let line='';
  if(cap<1)continue;
  for(const word of words){const gs=graphemes(word);if(gs.length>cap){if(line){out.push(line);line=''}for(let i=0;i<gs.length;i+=cap)out.push(gs.slice(i,i+cap).join(''));continue}
   const next=line?line+' '+word:word;if(graphemes(next).length>cap){out.push(line);line=word}else line=next}
  if(line)out.push(line);
  if(out.length<=lines&&out.length*size*1.25<=b.height)return {text:out.join('\n'),size,lineHeight:1.25,estimated:true};
 }
 throw Error('Text cannot fit safe area');
}
export const center=b=>({x:b.x+b.width/2,y:b.y+b.height/2});
export const inset=(b,x,y=x)=>rect(b.x+x,b.y+y,b.width-2*x,b.height-2*y);
