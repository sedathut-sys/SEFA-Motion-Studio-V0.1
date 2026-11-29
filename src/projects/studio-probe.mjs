import {validateProject} from '../engine/scene.mjs';
import {track} from '../engine/animation.mjs';
const k=track;
const panel={id:'panel',type:'product',base:{x:320,y:168,scale:.7,z:2},tracks:{scale:k([0,.7],[28,1,'out'],[59,1]),rotation:k([0,-.18],[30,0,'smooth'],[59,.08])}};
const light={base:{x:180,y:100,radius:260,intensity:.24,ambient:.35,color:'#4b8aff'},tracks:{x:k([0,100],[59,520,'smooth'])},overlay:true};
export const probe=validateProject({id:'StudioProbe',width:640,height:360,fps:30,durationInFrames:90,scenes:[
{id:'product',start:0,end:60,background:'#0a1425',camera:{base:{zoom:1},tracks:{zoom:k([0,1],[59,1.08,'smooth']),x:k([0,-12],[59,12,'smooth'])}},light,objects:[{id:'orb',type:'circle',base:{x:320,y:168,z:0,opacity:.22},props:{radius:116,color:'#3986f0'}},panel,{id:'caption',type:'text',base:{x:320,y:310,z:3},props:{text:'MODULAR MOTION',size:20,color:'#e5edff'},tracks:{opacity:k([0,0],[15,1,'out'])}}]},
{id:'logo',start:60,end:90,background:'#0a1425',objects:[{id:'mark',type:'product',base:{x:320,y:139,scale:.55,z:1},tracks:{rotation:k([0,.2],[29,0,'out'])}},{id:'logo',type:'text',base:{x:320,y:255,z:2},props:{text:'SEFA MOTION STUDIO',size:25,color:'#f1f6ff'},tracks:{opacity:k([0,0],[12,1,'out'])}}]}
]});
export const probeRenderers={product(ctx,p,e){const g=ctx.createLinearGradient(-78,-58,78,58);g.addColorStop(0,'#dbe9ff');g.addColorStop(.42,'#557dba');g.addColorStop(1,'#132847');ctx.fillStyle=g;ctx.strokeStyle='#92bbef';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-78,-58,156,116,18);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,255,255,'+(.1+.35*e.brightness)+')';ctx.fillRect(-62,-43,124,4);ctx.fillStyle='#09172b';ctx.beginPath();ctx.roundRect(-52,-28,104,56,8);ctx.fill();ctx.fillStyle='#8ed7ff';ctx.font='bold 27px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S',0,0)}};
