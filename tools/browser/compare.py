import sys,os,json
from PIL import Image, ImageChops
a,b=sys.argv[1:3]; bad=[]; worst={}
def frac(fa,fb,crop=None):
    A=Image.open(fa).convert('L'); B=Image.open(fb).convert('L')
    if crop: A=A.crop(crop(A)); B=B.crop(crop(B))
    d=ImageChops.difference(A,B).point(lambda v:255 if v>24 else 0)
    return sum(1 for v in d.tobytes() if v)/ (d.width*d.height)
for f in sorted(os.listdir(a)):
    if f.endswith('.json'):
        x=json.loads(open(f'{a}/{f}').read()); y=json.loads(open(f'{b}/{f}').read())
        k=lambda s:{q:s.get(q) for q in ('index','points','clears','softs','hards','best')}
        if k(x)!=k(y): bad.append((f,'state',k(x),k(y)))
    elif f.endswith('-play.png'):
        r=frac(f'{a}/{f}',f'{b}/{f}',lambda im:(0,int(im.height*.72),im.width,im.height))
        worst['play']=max(worst.get('play',0),r)
        if r>0.04: bad.append((f,round(r,4)))
    else:
        r=frac(f'{a}/{f}',f'{b}/{f}')
        worst['ui']=max(worst.get('ui',0),r)
        if r>0.02: bad.append((f,round(r,4)))
print({k:round(v,4) for k,v in worst.items()},'bad',bad)
