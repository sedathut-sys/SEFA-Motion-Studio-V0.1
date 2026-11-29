import {draw,W,H,FPS,FRAMES} from '../scene-v02.js';
import {validateProject} from '../engine/scene.mjs';
// The original cinematic renderer remains byte-for-byte unchanged. Adapter
// preserves its internal choreography until the later 3D/camera phases.
export const sonFilo=validateProject({id:'SonFiloTrailer',width:W,height:H,fps:FPS,durationInFrames:FRAMES,scenes:[{id:'legacy',start:0,end:FRAMES,objects:[{id:'legacy-film',type:'legacyFilm'}]}]});
export const sonFiloRenderers={legacyFilm:(ctx,props,env)=>draw(ctx,env.time.frame)};
