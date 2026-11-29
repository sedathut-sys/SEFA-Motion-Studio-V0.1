# Original deterministic score; no third-party audio assets.
import math, random, wave, array
from pathlib import Path
root=Path(__file__).resolve().parents[1]
dst=root/'public'/'score.wav'
dst.parent.mkdir(parents=True,exist_ok=True)
rate=44100
rng=random.Random(412)
tau=2*math.pi
notes=(55,65.406,49,55,73.416,49,55,55)
data=array.array('h')
for i in range(rate*20):
    t=i/rate
    note=notes[min(7,int(t/2.5))]
    edge=min(1,(t%2.5)*5,(2.5-t%2.5)*5)
    env=min(1,t/.6,(20-t)/.8)
    bass=.17*math.sin(tau*note*t)+.07*math.sin(tau*note*2*t)
    pad=.065*math.sin(tau*note*3*t+.25*math.sin(tau*.35*t))+.04*math.sin(tau*note*4.01*t)
    beat=t%(.5 if t>=7.2 and t<14.3 else 1)
    hit=.17*math.exp(-beat*12)*math.sin(tau*(55*beat+2*(1-math.exp(-beat*30))))
    sweep=0
    for mark in (3.65,7.2,11.1,14.3):
        d=t-mark
        if 0<=d<.65:
            sweep+=.18*math.exp(-d*6)*(math.sin(tau*(95*d+20*(1-math.exp(-d*12))))+.22*rng.uniform(-1,1))
    value=max(-.95,min(.95,env*(edge*(bass+pad)+hit+sweep)))
    data.append(int(value*32767))
with wave.open(str(dst),'wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(data.tobytes())
print('Generated 20-second original score')
