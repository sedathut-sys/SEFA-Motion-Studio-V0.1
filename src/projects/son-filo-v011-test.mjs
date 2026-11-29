import {validateTimeline,saveProject,loadProject} from '../engine/timeline/project.mjs';
import {generateMusic,effectEvent} from '../engine/audio/music.mjs';
const W=640,H=360,FPS=30,N=300;
const hash=(x,y)=>{let n=Math.imul(x+71,374761393)+Math.imul(y+17,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
function backdrop(){
 const width=320,height=180,pixels=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const neb=Math.exp(-((y-105-.27*x)**2)/1700)*(.45+.22*Math.sin(x*.055+y*.08)+.18*hash(x,y));
  const star=hash(x,y)>.993?150+100*hash(y,x):0;
  let c=[5+neb*35+star,9+neb*50+star,23+neb*85+star];
  const X=(x-247)/61,Y=(y-65)/61,q=X*X+Y*Y;
  if(q<=1){const Z=Math.sqrt(1-q),s=Math.max(.035,-.64*X-.42*Y+.65*Z),cloud=.5+.22*Math.sin(16*X+5*Math.sin(8*Y))+.16*Math.sin(21*Y+8*X),rim=(1-Z)**4; c=[(27+48*cloud)*s+12*rim,(58+81*cloud)*s+46*rim,(97+102*cloud)*s+90*rim]}
  else if(q<1.13){const glow=(1.13-q)/.13;c=c.map((v,i)=>v+glow*[12,27,58][i])}
  pixels.push(...c.map(clamp),255);
 }
 return {kind:'image',width,height,pixels};
}
// Custom project mesh data, drawn only by V0.11's existing 3D renderer.
function prism(poly,h){let vertices=poly.map(([x,z])=>[x,-h/2,z]).concat(poly.map(([x,z])=>[x,h/2,z])),n=poly.length,triangles=[];for(let i=1;i<n-1;i++)triangles.push([0,i,i+1],[n,n+i+1,n+i]);for(let i=0;i<n;i++){let j=(i+1)%n;triangles.push([i,j,j+n],[i,j+n,i+n])}return {kind:'mesh',vertices,triangles}}
const geometries={hull:prism([[0,2.1],[-.48,.55],[-.52,-1.1],[.52,-1.1],[.48,.55]],.34),wing:prism([[0,.85],[-1.85,-.8],[-1.47,-1.28],[1.47,-1.28],[1.85,-.8]],.13),block:{kind:'box',args:[.36,.35,.85]},cockpit:prism([[0,.92],[-.25,.25],[-.22,-.35],[.22,-.35],[.25,.25]],.24),engine:{kind:'box',args:[.27,.19,.12]}};
const materials={steel:{baseColor:'#9cb7d1',metallic:.68,roughness:.32},dark:{baseColor:'#344b64',metallic:.55,roughness:.4},glass:{baseColor:'#48a6de',metallic:.25,roughness:.2},ion:{baseColor:'#45cfff',emissive:1},enemy:{baseColor:'#bc5237',metallic:.4,roughness:.4},red:{baseColor:'#ff552c',emissive:1}};
const part=(id,geometry,material,transform={})=>({id,geometry,material,transform});
function ship(id,tx,ty,tz,s=1,enemy=false,move=0){
 const children=[part(id+'h','hull',enemy?'enemy':'steel'),part(id+'w','wing','dark',{ty:-.08}),part(id+'c','cockpit','glass',{ty:.25}),...[-1,1].flatMap((k,i)=>[part(id+'b'+i,'block','steel',{tx:k*.68,tz:-.69}),part(id+'e'+i,'engine',enemy?'red':'ion',{tx:k*.68,tz:-1.15})])];
 return {id,transform:{tx,ty,tz,sx:s,sy:s,sz:s,ry:enemy?2.4:-.27,rz:enemy?-.14:.09},tracks:{tx:[{frame:0,value:tx},{frame:110,value:tx+move}],rz:[{frame:0,value:0},{frame:110,value:enemy?-.18:.16}]},children};
}
const fleet={geometries,materials,nodes:[ship('lead',-.5,0,0,1,false,.6),ship('wing1',-2.5,.8,-2,.68,false,.35),ship('wing2',2.3,-.55,-2.7,.72,false,-.25)]};
const battle={geometries,materials,nodes:[ship('lead',-1.3,-.2,0,.9,false,1.7),ship('wing',-3,.8,-2,.55,false,1.2),ship('enemy',2.3,.2,-.8,.8,true,-1.6)]};
const light=[{type:'ambient',intensity:.62},{type:'directional',direction:[-1,2,1],color:'#c2eaff',intensity:3.1},{type:'directional',direction:[1,.2,-1],color:'#6b80ff',intensity:1.3}];
const obj=(type,props)=>({kind:'object',type,props});
const model=(data,a,b,r=8)=>obj('model3d',{model:data,camera:{orbit:true,base:{radius:r,elevation:.43,fov:43},tracks:{azimuth:[{frame:0,value:a},{frame:110,value:b}]}},render:{width:440,height:270,lights:light,shadows:false,environmentStrength:.9}});
const text=(text,size,color,motion='rise')=>obj('kineticText',{text,style:{size,color,tracking:1},motion:{preset:motion,unit:'letter',duration:14,stagger:1}});
const fx=(preset,seed)=>obj('presetFX',{preset,options:{seed},projection:{scale:.85}});
const clip=(id,asset,start,end,base={},more={})=>({id,asset,start,end,base,...more});
const layer=(id,...clips)=>({id,clips});
const plate=len=>layer('space',clip('stars','space',0,len,{x:320,y:180},{displayWidth:640,displayHeight:360}));
const bar=len=>layer('cinema',clip('top','black',0,len,{x:320,y:11}),clip('bottom','black',0,len,{x:320,y:349}));
const effects=[effectEvent('riser',2.5,{duration:.7,gain:.35}),effectEvent('whoosh',3.2,{gain:.5,pan:-.4}),effectEvent('impact',4.25,{gain:.85}),effectEvent('impact',5.65,{gain:.65,pan:.4}),effectEvent('chime',6.6,{duration:1,gain:.35})];
const p={schemaVersion:1,id:'SonFiloV011Test',width:W,height:H,fps:FPS,durationInFrames:N,assets:{
 space:backdrop(),black:obj('rect',{width:640,height:22,color:'#02040b'}),
 fleet:model(fleet,.6,1.05,9),battle:model(battle,-.7,.45,8.5),hero:model({geometries,materials,nodes:[ship('hero',0,0,0,1.3,false,0)]},.7,-.25,7.6),
 intro:text('Karanlık yaklaşıyor.',29,'#edf6ff'),introLabel:obj('text',{text:'U Z A K   G E L E C E K',size:11,color:'#79d9ff'}),
 attack:text('Savunma hattına geç.',27,'#edf6ff'),attackLabel:obj('text',{text:'S O N   F İ L O',size:11,color:'#ffad74'}),
 title:text('GALAKSİ SAVAŞLARI',33,'#edf8ff','pop'),subtitle:text('S O N   F İ L O',25,'#72dcff','fade'),tag:obj('text',{text:'BİR UZAY SAVAŞI MACERASI',size:12,color:'#afc3dc'}),
 blast:fx('explosion',14),blast2:fx('explosion',32),energy:fx('energy',4),laser:obj('rect',{width:85,height:2,color:'#ffb064'}),blueLaser:obj('rect',{width:95,height:2,color:'#70dfff'}),
 music:{kind:'audio',score:generateMusic({duration:10,bpm:120,root:38,seed:81})},sound:{kind:'audio',score:{duration:10,sampleRate:48000,tracks:[{id:'fx',events:effects}]}}
},scenes:[
 {id:'arrival',start:0,end:105,background:'#050917',layers:[plate(105),layer('ships',clip('fleet','fleet',0,105,{x:280,y:151,scale:1.36})),layer('titles',clip('small','introLabel',9,105,{x:320,y:271}),clip('title','intro',12,105,{x:320,y:300})),bar(105)]},
 {id:'battle',start:96,end:201,transition:{type:'dissolve',frames:9},background:'#060817',layers:[plate(105),layer('ships',clip('battle','battle',0,105,{x:320,y:154,scale:1.34})),layer('lasers',...Array.from({length:7},(_,i)=>clip('laser'+i,i%2?'laser':'blueLaser',i*10,i*10+20,{y:90+(i*37)%125,rotation:i%2?-.15:.13},{tracks:{x:[{frame:0,value:i%2?670:-60},{frame:19,value:i%2?-60:670}]}}))),layer('effects',clip('blast','blast',31,73,{x:450,y:156,scale:.75}),clip('blast2','blast2',72,105,{x:195,y:116,scale:.7})),layer('titles',clip('label','attackLabel',6,105,{x:320,y:274}),clip('attack','attack',9,105,{x:320,y:303})),bar(105)]},
 {id:'final',start:192,end:300,transition:{type:'dissolve',frames:9},background:'#040815',layers:[plate(108),layer('hero',clip('hero','hero',0,108,{x:320,y:128,scale:1.32})),layer('energy',clip('energy','energy',4,60,{x:320,y:145,opacity:.4,scale:.8})),layer('titles',clip('title','title',10,108,{x:320,y:235}),clip('subtitle','subtitle',30,108,{x:320,y:276}),clip('tag','tag',45,108,{x:320,y:315})),bar(108)]}
],audioTracks:[{id:'music',gain:.85,clips:[{id:'score',asset:'music',start:0,end:N,fadeOut:18}]},{id:'effects',gain:.75,clips:[{id:'fx',asset:'sound',start:0,end:N,fadeOut:12}]}]};
export const sonFiloTest=loadProject(saveProject(validateTimeline(p)));
