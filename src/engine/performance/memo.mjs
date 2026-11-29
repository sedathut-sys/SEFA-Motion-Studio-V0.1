// Bounded LRU for successfully resolved values. In-flight calls are coalesced.
export function createMemo({maxBytes=16*1048576,maxEntries=64,size=v=>JSON.stringify(v).length*2,copy=v=>structuredClone(v)}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<0||!Number.isSafeInteger(maxEntries)||maxEntries<0)throw Error('Invalid cache limit');
 const entries=new Map(),pending=new Map();let bytes=0,hits=0,misses=0,evictions=0,generation=0;
 function trim(){while(bytes>maxBytes||entries.size>maxEntries){const k=entries.keys().next().value;bytes-=entries.get(k).size;entries.delete(k);evictions++}}
 return {async get(key,load){if(entries.has(key)){hits++;const e=entries.get(key);entries.delete(key);entries.set(key,e);return copy(e.value)}
 if(pending.has(key)){hits++;return copy(await pending.get(key))}
 misses++;const g=generation;const task=Promise.resolve().then(load).then(v=>{const n=size(v);if(g===generation&&Number.isFinite(n)&&n>=0&&n<=maxBytes&&maxEntries){entries.set(key,{value:v,size:n});bytes+=n;trim()}return v});pending.set(key,task);try{return copy(await task)}finally{if(pending.get(key)===task)pending.delete(key)}},
 clear(){generation++;entries.clear();pending.clear();bytes=0},
 stats(){return {entries:entries.size,bytes,hits,misses,evictions,pending:pending.size}}}
}
