import pathlib,hashlib,json,math
from PIL import Image,ImageChops,ImageStat
out=pathlib.Path('out');result={}
for engine in ['three','blender']:
    pair=[]
    for state in ['before','after']:
        p=out/(engine+'-'+state)/'frame.png';im=Image.open(p).convert('RGB');im.load();assert im.size==(1280,720)
        pair.append(im)
        result[engine+'-'+state]={'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
    d=ImageChops.difference(*pair);stats=ImageStat.Stat(d)
    result[engine]={'meanAbsoluteRgbDifference':sum(stats.mean)/3,'pixelsAnyChannelAbove8':sum(max(px)>8 for px in d.getdata())/(1280*720)}
    assert result[engine]['meanAbsoluteRgbDifference']>0
result['conditions']=json.loads((out/'conditions.json').read_text())
result['queue']=json.loads((out/'queue.json').read_text())
(out/'look-verification.json').write_text(json.dumps(result,indent=2));print('SEFA_LOOK '+json.dumps(result))
