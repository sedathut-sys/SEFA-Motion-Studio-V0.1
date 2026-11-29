import {matrix,transformPoint} from '../3d/transform.mjs';
import {add,rotateQ} from './quaternion.mjs';
import {forwardKinematics} from './rig.mjs';
// Rigid attachments: bind an existing model geometry to any joint.
// Deformable weighted skinning is deliberately separate future work.
export function bindModel(model,rig,attachments,pose={}){const world=forwardKinematics(rig,pose),geometries={},nodes=[],ids=new Set();for(const a of attachments){if(!a.id||ids.has(a.id)||!Object.hasOwn(world,a.joint)||!Object.hasOwn(model.geometries,a.geometry)||!Object.hasOwn(model.materials,a.material))throw Error('Invalid rigid attachment');ids.add(a.id);const g=model.geometries[a.geometry],j=world[a.joint],local=matrix(a.transform||{});geometries[a.id]={...g,vertices:g.vertices.map(v=>add(j.position,rotateQ(j.rotation,transformPoint(local,v))))};nodes.push({id:a.id,geometry:a.id,material:a.material})}return {...model,geometries,nodes}}
