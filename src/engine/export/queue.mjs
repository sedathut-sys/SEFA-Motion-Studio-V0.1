export async function runQueue(jobs,worker,{onStatus=()=>{},stopOnError=true}={}){
 if(!Array.isArray(jobs)||!jobs.length||jobs.length>20||typeof worker!=='function')throw Error('Invalid queue');
 const ids=new Set();for(const j of jobs)if(!j||typeof j.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(j.id)||ids.has(j.id))throw Error('Invalid or duplicate job id');else ids.add(j.id);
 const results=jobs.map(j=>({id:j.id,status:'queued'}));onStatus(structuredClone(results));
 let stopped=false;
 for(let i=0;i<jobs.length;i++){
  const x=results[i];if(stopped){x.status='skipped';onStatus(structuredClone(results));continue}
  x.status='running';onStatus(structuredClone(results));const begin=Date.now();
  try{x.result=await worker(jobs[i]);x.status='completed'}catch(e){x.status='failed';x.error=e.message;stopped=stopOnError}
  x.elapsedMs=Date.now()-begin;onStatus(structuredClone(results))
 }
 return results
}
