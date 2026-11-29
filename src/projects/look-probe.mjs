import {qualityProbe} from './render-probe.mjs';
import {applyStudioLook} from '../engine/quality/look.mjs';
import {validateTimeline} from '../engine/timeline/project.mjs';
export function lookProbe(backend,enhanced=false){
 const p=structuredClone(qualityProbe(backend));p.id=backend+'-'+(enhanced?'after':'before');p.renderBackend=backend;p.assets.model.props.backend=backend;
 if(backend==='blender')p.assets.model.props.render.blender={samples:24};
 return validateTimeline(enhanced?applyStudioLook(p):p)
}
