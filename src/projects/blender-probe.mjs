import {qualityProbe} from './render-probe.mjs';
import {validateTimeline} from '../engine/timeline/project.mjs';
export function blenderProbe(){const p=qualityProbe('three');p.id='BlenderRenderProbe';p.renderBackend='blender';p.assets.model.props={...p.assets.model.props,render:{...p.assets.model.props.render,blender:{samples:24}}};return validateTimeline(p)}
