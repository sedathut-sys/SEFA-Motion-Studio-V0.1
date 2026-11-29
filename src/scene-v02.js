// V0.2 — deterministic CPU-projected 3D meshes and procedural cinematic plates.
export const W=1280,H=720,FPS=30,FRAMES=600;
const PI=Math.PI,TAU=PI*2,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
const hash=(x,y=0)=>{let n=Math.sin(x*127.1+y*311.7+17.17)*43758.5453;return n-Math.floor(n)};
function noise(x,y){let a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);return lerp(lerp(hash(a,b),hash(a+1,b),u),lerp(hash(a,b+1),hash(a+1,b+1),u),v)}
function fbm(x,y){let f=0,k=.53;for(let i=0;i<5;i++){f+=k*noise(x,y);x=x*2.03+9.1;y=y*2.03+2.3;k*=.49}return f}
function rgba(r,g,b,a){return 'rgba('+r+','+g+','+b+','+cl(a)+')'}
function glow(c,x,y,r,col){if(r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function line(c,x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
let sky,planet;
function plates(){if(sky)return;sky=canvas(640,360);let ctx=sky.getContext('2d'),im=ctx.createImageData(640,360);
for(let y=0;y<360;y++)for(let x=0;x<640;x++){let u=x/640,v=y/360,n=fbm(u*8,v*5),m=fbm(u*14+23,v*10+4),ridge=Math.exp(-Math.pow((v-.68+.46*u+.11*Math.sin(u*7)+.19*(n-.5))/.17,2)),cloud=Math.pow(cl((n-.26)*2.5),2)*ridge,fil=Math.pow(cl((m-.32)*2.1),3)*ridge,ix=(y*640+x)*4;im.data[ix]=3+cloud*39+fil*78;im.data[ix+1]=6+cloud*55+fil*28;im.data[ix+2]=15+cloud*93+fil*90;im.data[ix+3]=255}
ctx.putImageData(im,0,0);for(let i=0;i<1500;i++){let x=hash(i,18)*640,y=hash(i,21)*360,a=.15+hash(i,23)*.7,r=hash(i,25);ctx.fillStyle=rgba(180+60*r,203+35*r,255,a);ctx.fillRect(x,y,r>.985?1.3:.6,r>.985?1.3:.6);if(r>.99)glow(ctx,x,y,4,rgba(100,175,255,.35))}
planet=canvas(520,520);ctx=planet.getContext('2d');im=ctx.createImageData(520,520);const R=249;for(let y=0;y<520;y++)for(let x=0;x<520;x++){let X=(x-260)/R,Y=(260-y)/R,q=X*X+Y*Y;if(q>1)continue;let Z=Math.sqrt(1-q),u=Math.atan2(X,Z),v=Math.asin(Y),n=fbm(u*3.2+6,v*4.8+1),m=fbm(u*9+12,v*13+4),cloud=cl((fbm(u*8+.4*Math.sin(v*9),v*16)-.49)*5),land=cl((n-.44)*4),shade=Math.max(.012,-.63*X+.58*Y+.39*Z),rim=Math.pow(1-Z,5)*cl(shade*2),ix=(y*520+x)*4;im.data[ix]=(15+land*78+m*20+cloud*80)*shade+rim*42;im.data[ix+1]=(36+land*71+m*22+cloud*92)*shade+rim*115;im.data[ix+2]=(68+land*48+m*26+cloud*115)*shade+rim*195;im.data[ix+3]=255}
ctx.putImageData(im,0,0);}
function space(c,t,zoom=1,shift=0){plates();c.fillStyle='#030710';c.fillRect(0,0,W,H);let w=W*(1.18+zoom*.08),h=H*(1.18+zoom*.08);c.drawImage(sky,(W-w)/2+shift*.2,(H-h)/2,w,h);for(let i=0;i<170;i++){let z=.2+hash(i,51)*1.6,x=((hash(i,52)*W+shift*z-t*3*z)%W+W)%W,y=hash(i,54)*H,r=hash(i,55);c.fillStyle=rgba(195,226,255,.16+r*.55);c.fillRect(x,y,r>.96?2:1,r>.96?2:1);if(r>.986)glow(c,x,y,9,rgba(120,185,255,.23))}}
function world(c,x,y,r){plates();glow(c,x-r*.25,y-r*.25,r*1.17,rgba(28,108,171,.21));c.drawImage(planet,x-r*1.045,y-r*1.045,r*2.09,r*2.09);c.save();c.beginPath();c.arc(x,y,r,3.75,5.2);c.strokeStyle='#86d9ef';c.lineWidth=1.3;c.shadowBlur=13;c.shadowColor='#4195da';c.stroke();c.restore()}
const V=(x,y,z)=>[x,y,z],sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)};
const mesh=[];
function face(p,mat,detail=false){mesh.push({p,mat,detail})}
const ring=(z,w,h,y=0)=>[V(-w*.65,y+h,z),V(w*.65,y+h,z),V(w,y+h*.34,z),V(w,y-h*.36,z),V(w*.57,y-h,z),V(-w*.57,y-h,z),V(-w,y-h*.36,z),V(-w,y+h*.34,z)];
function hull(rings,mat){for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){let k=(i+1)%8;face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],mat)}face([...rings[0]].reverse(),mat);face(rings.at(-1),mat)}
function slab(points,top,bottom,mat){let a=points.map(([x,z])=>V(x,top,z)),b=points.map(([x,z])=>V(x,bottom,z));face(a,mat);face([...b].reverse(),mat);for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face([a[i],b[i],b[j],a[j]],mat)}}
function block(x,y,z,w,h,d,mat){hull([ring(z-d/2,w/2,h/2,y).map(p=>[p[0]+x,p[1],p[2]]),ring(z+d/2,w/2,h/2,y).map(p=>[p[0]+x,p[1],p[2]])],mat)}
hull([ring(-158,2,2),ring(-105,20,12),ring(-43,37,21),ring(48,35,24),ring(110,24,15)],'steel');
hull([ring(-92,8,2,15),ring(-55,16,6,23),ring(-18,18,8,27),ring(13,9,3,26)],'glass');
for(const s of [-1,1]){
 slab([[s*24,-56],[s*58,-30],[s*123,73],[s*112,112],[s*78,84],[s*39,57]],6,-8,'wing');
 slab([[s*43,-18],[s*74,25],[s*106,76],[s*91,79],[s*64,49]],10,6,'armor');
 slab([[s*30,15],[s*56,20],[s*72,74],[s*55,89],[s*38,64]],16,8,'steel');
 slab([[s*94,55],[s*111,70],[s*112,104],[s*102,96]],21,8,'dark');
 block(s*42,-2,75,28,30,72,'engine');block(s*42,-2,117,24,23,14,'dark');block(s*42,-2,125,15,15,3,'emit');
 block(s*67,10,49,8,9,45,'dark');block(s*67,10,22,4,4,11,'emit');
 for(let k=0;k<6;k++){block(s*(22+k*3),23-k*.7,30+k*6,5,2.2,5,'dark')}
 for(let k=0;k<4;k++){let xx=s*(55+k*8),zz=21+k*15;slab([[xx-2,zz],[xx+2,zz],[xx+5*s,zz+10],[xx+s,zz+10]],11,10,'stripe')}
 block(s*112,7,84,3,3,13,'emit');
}
block(0,19,66,15,10,34,'armor');block(0,25,70,3,3,18,'emit');
const color={steel:[104,128,149],wing:[68,94,117],armor:[158,175,184],dark:[25,38,50],engine:[76,96,112],glass:[35,124,155],stripe:[205,153,77],emit:[95,220,255]};
function rot(p,yaw,pitch,roll){let [x,y,z]=p;let a=Math.cos(yaw),b=Math.sin(yaw);[x,z]=[a*x+b*z,-b*x+a*z];a=Math.cos(pitch);b=Math.sin(pitch);[y,z]=[a*y-b*z,b*y+a*z];a=Math.cos(roll);b=Math.sin(roll);return [a*x-b*y,b*x+a*y,z]}
function project(p){let f=760/p[2];return [W/2+p[0]*f,H/2-p[1]*f,f]}
function craft(c,o,t){let {x,y,z,yaw=0,pitch=0,roll=0,s=1,enemy=false}=o;let tf=p=>{let a=rot(p.map(v=>v*s),yaw,pitch,roll);return [a[0]+x,a[1]+y,a[2]+z]};
let faces=[];for(let f of mesh){let p=f.p.map(tf);if(p.some(q=>q[2]<75))continue;let n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));let avg=p.reduce((a,b)=>a.map((v,i)=>v+b[i]/p.length),[0,0,0]);let center=[avg[0]-x,avg[1]-y,avg[2]-z];if(dot(n,center)<0)n=n.map(v=>-v);let depth=avg[2],lit=cl(.24+.69*Math.max(0,dot(n,unit([-0.6,.8,-.55])))+.22*Math.max(0,dot(n,unit([.9,.1,.65]))));let base=f.mat==='emit'?(enemy?[255,117,59]:color.emit):f.mat==='glass'?(enemy?[143,70,37]:color.glass):color[f.mat];let fac=f.mat==='emit'?1:lit,sh=base.map((v,i)=>Math.round(Math.min(255,v*fac+(f.mat==='glass'?16:3))));faces.push({pts:p.map(project),depth,fill:'rgb('+sh.join(',')+')',mat:f.mat})}
for(const ex of [-42,42]){let a=tf([ex,-2,127]),b=tf([ex,-2,222+15*Math.sin(t*17+ex)]);if(a[2]<75||b[2]<75)continue;let A=project(a),B=project(b),rr=Math.min(125,25*A[2]*s);c.save();c.globalCompositeOperation='screen';glow(c,A[0],A[1],rr,enemy?rgba(255,90,30,.58):rgba(34,138,255,.65));let g=c.createLinearGradient(A[0],A[1],B[0],B[1]);g.addColorStop(0,enemy?'#ffdfaa':'#e3ffff');g.addColorStop(.23,enemy?rgba(255,105,36,.8):rgba(42,164,255,.85));g.addColorStop(1,'transparent');line(c,A[0],A[1],B[0],B[1],g,Math.max(1,9*A[2]*s));c.restore()}
faces.sort((a,b)=>b.depth-a.depth);for(const f of faces){c.beginPath();f.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=f.fill;c.fill();c.strokeStyle=f.fill;c.lineWidth=.65;c.stroke();if(f.mat==='emit'){let p=f.pts[0];glow(c,p[0],p[1],Math.min(20,7*p[2]*s),enemy?rgba(255,89,33,.45):rgba(49,190,255,.55))}}
}
function fleet(c,ships,t){ships.sort((a,b)=>b.z-a.z);for(const o of ships)craft(c,o,t)}
function flare(c,x,y,a){c.save();c.globalCompositeOperation='screen';glow(c,x,y,160,rgba(59,142,246,.23*a));glow(c,x,y,32,rgba(210,238,255,.85*a));let g=c.createLinearGradient(x-420,y,x+420,y);g.addColorStop(0,'transparent');g.addColorStop(.5,rgba(119,197,255,.55*a));g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-420,y-1,840,2);c.restore()}
function explosion(c,x,y,p){if(p<0||p>1)return;let a=1-p,r=10+95*p;c.save();c.globalCompositeOperation='screen';glow(c,x,y,r*1.9,rgba(255,80,20,.45*a));glow(c,x,y,r,rgba(255,155,60,.75*a));glow(c,x,y,r*.35,rgba(255,245,193,a));for(let i=0;i<44;i++){let th=hash(i,9)*TAU,d=p*(35+hash(i,4)*155);line(c,x+Math.cos(th)*d,y+Math.sin(th)*d,x+Math.cos(th)*(d+9+10*a),y+Math.sin(th)*(d+9+10*a),rgba(255,184,87,a),1.5)}c.restore()}
function txt(c,s,x,y,size,col,tracking=0,weight=700){c.font=weight+' '+size+'px Arial, sans-serif';c.textBaseline='middle';c.fillStyle=col;c.textAlign='center';if(!tracking){c.fillText(s,x,y);return}let w=[...s].map(ch=>c.measureText(ch).width+tracking),at=x-(w.reduce((a,b)=>a+b,0)-tracking)/2;c.textAlign='left';[...s].forEach((ch,i)=>{c.fillText(ch,at,y);at+=w[i]})}
function title(c,t,a,b,small,big){let alpha=Math.min(ease((t-a)/.55),ease((b-t)/.5));if(alpha<=0)return;c.save();c.globalAlpha=alpha;let y=556+12*(1-alpha),g=c.createLinearGradient(0,y-82,0,y+77);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(1,4,12,.70)');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,y-82,W,159);txt(c,small,640,y-28,12,'#8edcff',4,600);txt(c,big,640,y+12,37,'#f1f5fc',.8,700);c.restore()}
export function draw(c,frame){let t=frame/FPS; c.clearRect(0,0,W,H);
if(t<4.6){let p=t/4.6;space(c,t,1,-60*p);world(c,920-110*p,365,325+35*p);flare(c,680-80*p,132,.75);fleet(c,[{x:-160+80*p,y:-15,z:640-165*p,yaw:-.68,pitch:.16,roll:-.14,s:1.2},{x:-315+85*p,y:-110,z:870-100*p,yaw:-.65,pitch:.1,roll:-.1,s:.85},{x:75+80*p,y:95,z:970-160*p,yaw:-.8,pitch:.2,roll:.12,s:.8}],t);title(c,t,.4,4.45,'UZAK GELECEK','Karanlık yaklaşıyor.')}
else if(t<8.6){let p=(t-4.6)/4;space(c,t,1,110*p);world(c,1060,260,240);fleet(c,[{x:-110+145*p,y:20,z:465-70*p,yaw:1.02+.42*p,pitch:.25-.14*p,roll:-.16+.24*p,s:1.23},{x:-210,y:-87,z:830-130*p,yaw:1.4,pitch:.16,roll:-.12,s:.8},{x:240-85*p,y:110,z:980-140*p,yaw:1.1,pitch:.22,s:.85}],t);title(c,t,4.7,8.5,'SON FİLO','Savunma hattına geç.')}
else if(t<14.7){let p=(t-8.6)/6.1;space(c,t,1,180*p);world(c,1100,105,270);let ships=[];for(let i=0;i<4;i++){ships.push({x:-350+((p*520+i*105)%650),y:-100+i*58,z:700+i*125-160*p,yaw:-1.05,pitch:.12,roll:.15*Math.sin(t*2+i),s:1});ships.push({x:350-((p*390+i*80)%520),y:125-i*64,z:840+i*110-140*p,yaw:1.9,pitch:-.1,roll:-.2,s:.8,enemy:true})}ships.push({x:-240+150*p,y:-80+75*p,z:440-50*p,yaw:-.85,pitch:.17,roll:-.22,s:1.14});fleet(c,ships,t);c.save();c.globalCompositeOperation='screen';for(let i=0;i<15;i++){let k=(t*1.8+hash(i,5)*2)%1,x=-180+k*1640,y=140+hash(i,7)*410,enemy=i%3===0,dx=enemy?125:-125;line(c,x,y,x+dx,y+dx*.12,enemy?rgba(255,91,38,.32):rgba(49,146,255,.35),9);line(c,x,y,x+dx,y+dx*.12,enemy?'#ffb47b':'#c1f4ff',2)}c.restore();for(let i=0;i<5;i++)explosion(c,450+hash(i,81)*680,150+hash(i,83)*350,(t-9.1-i*.88)/.86);title(c,t,8.8,11.5,'TEMAS KURULDU','Düşman dalgalarına karşı.');title(c,t,11.65,14.55,'SON SAVUNMA','Filo düşmeyecek.')}
else {let p=(t-14.7)/5.3;space(c,t,1,-30*p);world(c,950,285,320);c.fillStyle='rgba(1,4,12,.40)';c.fillRect(0,0,W,H);fleet(c,[{x:0,y:100,z:440-45*p,yaw:-.42+.24*p,pitch:.17,roll:-.09,s:1.12}],t);flare(c,640,366,.7);c.save();c.globalAlpha=ease(p*5);let g=c.createLinearGradient(0,395,0,630);g.addColorStop(0,'transparent');g.addColorStop(.32,'rgba(2,5,14,.72)');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,395,W,235);txt(c,'GALAKSİ SAVAŞLARI',640,458,52,'#f3f8ff',3,800);line(c,375,492,905,492,'#417e9e',1);txt(c,'SON FİLO',640,528,37,'#91e5ff',10,700);txt(c,'BİR UZAY SAVAŞI MACERASI',640,584,12,'#bdd2e3',4,600);c.restore()}
let v=c.createRadialGradient(640,360,220,640,360,740);v.addColorStop(.22,'transparent');v.addColorStop(1,'rgba(0,0,0,.77)');c.fillStyle=v;c.fillRect(0,0,W,H);c.fillStyle='#02040a';c.fillRect(0,0,W,48);c.fillRect(0,H-48,W,48);
let cut=Math.max(1-ease(t/.55),ease((t-19.5)/.5));for(const k of [4.6,8.6,14.7])cut=Math.max(cut,.35*cl(1-Math.abs(t-k)/.15));c.fillStyle=rgba(0,0,0,cut);c.fillRect(0,0,W,H);
}
