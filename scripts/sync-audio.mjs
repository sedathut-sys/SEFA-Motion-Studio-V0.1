import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const [video,wav,output]=process.argv.slice(2);
if(!video||!wav||!output||new Set([video,wav,output].map(p=>resolve(p))).size!==3)throw Error('Usage: node scripts/sync-audio.mjs <video.mp4> <source.wav> <output.mp4> (distinct files)');
const duration=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','default=nw=1:nk=1',video],{encoding:'utf8'}).trim();
if(!Number.isFinite(Number(duration))||Number(duration)<=0)throw Error('Cannot determine video duration');
execFileSync('ffmpeg',['-v','error','-y','-i',video,'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',duration,output],{stdio:'inherit'});
console.log('Synced audio without video re-render:',output);
