"""Measure complete command wall time and approximate peak summed process-tree RSS.
Linux /proc sampling. Shared pages can be counted multiple times; short spikes can be missed."""
import json, os, sys, subprocess, time
from pathlib import Path
label, output, *cmd=sys.argv[1:]
p=subprocess.Popen(cmd,start_new_session=True)
known={p.pid};peak=0;count=0;start=time.monotonic()
def sample():
    global peak,count
    stats={}
    for entry in Path('/proc').iterdir():
        if not entry.name.isdigit():continue
        try:
            s=(entry/'stat').read_text();tail=s[s.rfind(')')+2:].split()
            stats[int(entry.name)]=(int(tail[1]),int(tail[3]),max(0,int(tail[21]))*os.sysconf('SC_PAGE_SIZE'))
        except (OSError,ValueError,IndexError):pass
    changed=True
    while changed:
        before=len(known)
        known.update(pid for pid,(ppid,session,rss) in stats.items() if ppid in known or session==p.pid)
        changed=len(known)>before
    peak=max(peak,sum(stats[pid][2] for pid in known if pid in stats))
    count+=1
while p.poll() is None:
    sample();time.sleep(.05)
sample()
d={'label':label,'seconds':round(time.monotonic()-start,3),'peakMiB':round(peak/1048576,2),'samples':count,'exitCode':p.returncode,'method':'50ms sampled process-tree summed RSS'}
Path(output).write_text(json.dumps(d,indent=2));print('SEFA_MEASURE '+json.dumps(d),flush=True)
sys.exit(p.returncode)
