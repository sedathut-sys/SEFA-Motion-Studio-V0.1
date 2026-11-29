import {resolve,sep} from 'node:path';
import {realpath,stat} from 'node:fs/promises';
export async function editorFile(root,raw){
 let path=decodeURIComponent(new URL(raw,'http://localhost').pathname);
 if(path==='/')path='/editor/index.html';
 if(path.includes('\\')||path.includes('\0'))throw Error('Forbidden');
 const prefix=['/editor/','/src/','/public/','/node_modules/three/'].find(p=>path.startsWith(p));
 if(!prefix)throw Error('Forbidden');
 const base=resolve(root,'.'+prefix),f=resolve(root,'.'+path);
 if(!f.startsWith(base+sep))throw Error('Forbidden');
 const [actual,allowed]=await Promise.all([realpath(f),realpath(base)]);
 if(!actual.startsWith(allowed+sep)||!(await stat(actual)).isFile())throw Error('Forbidden');
 return actual
}
