// Optional physical surface and studio lighting controls, shared by Three and Cycles.
const finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fields=(v,allowed)=>{if(!plain(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw Error('Invalid studio look field')};
export function studioLook(props){
 const raw=props.render?.studioLook;if(raw===undefined)return null;
 fields(raw,['materials','shadow','sunAngle','pointRadius']);
 if(props.glbBase64)throw Error('Studio look currently requires JSON geometry');
 const materials={};
 for(const [id,v] of Object.entries(raw.materials??{})){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||['constructor','prototype','__proto__'].includes(id)||props.model&&!Object.hasOwn(props.model.materials,id))throw Error('Unknown studio material '+id);
  fields(v,['coat','coatRoughness','ior','anisotropy','anisotropyRotation']);
  const m={coat:0,coatRoughness:.15,ior:1.5,anisotropy:0,anisotropyRotation:0,...v};
  if(!finite(m.coat,0,1)||!finite(m.coatRoughness,0,1)||!finite(m.ior,1,2.333)||!finite(m.anisotropy,0,1)||!finite(m.anisotropyRotation,-Math.PI,Math.PI))throw Error('Invalid physical surface');
  materials[id]=m
 }
 if(raw.materials!==undefined&&!plain(raw.materials))throw Error('Invalid studio materials');
 const shadow={extent:7,bias:-.0002,normalBias:.02,mapSize:1024,...raw.shadow};
 if(raw.shadow!==undefined)fields(raw.shadow,['extent','bias','normalBias','mapSize']);
 if(!finite(shadow.extent,1,40)||!finite(shadow.bias,-.01,.01)||!finite(shadow.normalBias,0,.2)||![512,1024,2048,4096].includes(shadow.mapSize))throw Error('Invalid shadow controls');
 const sunAngle=raw.sunAngle??.14,pointRadius=raw.pointRadius??.2;
 if(!finite(sunAngle,.001,1)||!finite(pointRadius,.001,3))throw Error('Invalid light size');
 return {materials,shadow,sunAngle,pointRadius};
}
// Applies a reusable look to existing JSON materials without changing geometry or camera.
export function applyStudioLook(project,{finish='coated',shadowMapSize=2048}={}){
 if(!['coated','satin'].includes(finish))throw Error('Unknown studio finish');
 const q=structuredClone(project);
 for(const a of Object.values(q.assets)){
  if(a.kind!=='object'||a.type!=='model3d'||!a.props.model)continue;
  const p=a.props,materials={};
  for(const [name,m] of Object.entries(p.model.materials)){
   const metal=(m.metallic??0)>.5;
   materials[name]={coat:metal?(finish==='coated'?.55:.15):.08,coatRoughness:finish==='coated'?.17:.32,ior:1.5,anisotropy:metal?.35:0,anisotropyRotation:0};
  }
  p.render={...p.render,studioLook:{materials,shadow:{mapSize:shadowMapSize,extent:7,bias:-.00015,normalBias:.012},sunAngle:.30,pointRadius:.45}};
  studioLook(p)
 }
 return q
}
