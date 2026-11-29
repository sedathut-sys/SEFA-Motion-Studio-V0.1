const profiles=Object.freeze({
 preview:Object.freeze({backend:'legacy',width:640,height:360,shadows:false,shadowMapSize:512,environmentStrength:.5,samples:8}),
 standard:Object.freeze({backend:'three',width:1280,height:720,shadows:true,shadowMapSize:1024,environmentStrength:1,samples:24}),
 cinematic:Object.freeze({backend:'blender',width:1920,height:1080,shadows:true,shadowMapSize:2048,environmentStrength:1,samples:64})
});
export const qualityProfiles=profiles;
export function qualitySettings(name,overrides={}){
 if(!Object.hasOwn(profiles,name))throw Error('Unknown quality profile');
 const p={...profiles[name],...overrides};
 if(!['legacy','three','blender'].includes(p.backend)||![p.width,p.height,p.samples,p.shadowMapSize].every(Number.isInteger)||p.width<1||p.height<1||p.width*p.height>8294400||p.samples<1||p.samples>256||![256,512,1024,2048,4096].includes(p.shadowMapSize)||typeof p.shadows!=='boolean'||!Number.isFinite(p.environmentStrength)||p.environmentStrength<0)throw Error('Invalid quality settings');
 return {name,backend:p.backend,width:p.width,height:p.height,render:{width:p.width,height:p.height,shadows:p.shadows,shadowMapSize:p.shadowMapSize,environmentStrength:p.environmentStrength,blender:{samples:p.samples}}};
}
