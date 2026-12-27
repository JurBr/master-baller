"""Draws the thirteen cities of the home screen and saves them as img/city/<city>.png (195 x 844: the city on top, below it the houses that stand in front of your ground).
The game puts your own stadium in between (src/city.js), so it always shows your stands and colours.
Needs Playwright with Chrome, numpy and Pillow. Run from the main folder: python3 art/bake.py [city ...]"""
import sys,io,base64,json,re,os
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
PAL=('16131F 231E33 3A3350 1D1B1A F4EFF7 B7AECB EC3C85 F57AAE B6205F 13ADEC 62CDF5 127AA5 3DDC84 E5484D F5A524 F2C623 FFF3B0 8D8A96 5D5A66 2E8B4A 33964F 235F49 276A50 12352F 1B5140 2F7D52 1E1833 1B1630 241A40 33204F 4A2560 6E2A6C A03079 2A2440 4A4262 6E628C 8E7FA8 D7DCE2 8A6238 6E4C2C D9B77A C9A577 CDEFFC 1E3A5C 584D75 7A2B57 5E1F43 3A2468 2A1A4E 1E5C7A 154760 33965A 267048 4A2F4E 3B2643 37205C 452363 5A2769 2C1D50 191528 1D1735 4A3370 5C4288 2A4F63 2B6E5C 1E8A4A E8B48A 8A5A3C 5E3B28 8FC9A0 4A8A78 2A1F48 3A2A5E D9A07A 4A3040 9FD8B4 E8D9A0 1B3A4A 2A5A63 FFFFFF E8743B 8C2F6B 2FB3A8 1F7F86 C2452D 9A2A52 F7B05A 0F5E78 C95A86 0F1A33 12244A 3C8FB0 9FD8F0 B6402F 7A2B28 D9B77A A8845A A8703F F0E2C4 B79A7A E8D0A0 A8452D 8A3A2C C96A4A A8A0B4 6E6680 8D8599 F9C9D6 BFE6F2 FFE9B0 CFF0DC E8B46A D9954F C9843F F0D09A B9864A 1F9A98 157A80 DCE8F4 B9CCE4 C9DAEC A8BEDC 8EA6C9 5D6A8A 4A4A7A 33335E 1E9AB8 0F1226 121633 161C44 1E2A63 274A8A 2F7AB0 4AB0D9 9FE0F0 1E6AA0 14386A 24244E 3A3A7A 33263E 201A2E 6E4460 A85A60 3E8A4E 8A9A3C C9A23C 6E8A3A A8527A C97A2B A8302F C9962B 2F6A4E 336F4C 267058 2F7D6A 77737F 33304A 5E3B38 8A5A4A C9A06A D9B98A F0A08A D9604A F08A4A FFE09A 6E2A5A A8405A 54387A 7A4A8E 2A2050 161A38 3A3348 4A4258 5E9CCB 7FB4DC 9CC8E6 BEDDEE F0E2D0 F7D9B0 B5654A A8553C C47A5C 9A4A3A 8F7566 A2877A C9B39A D9C9B4 3C5A78 3C8FD0 5AA6DC 7CBCE8 BEE2F4 2F86B8 F4E2B4 E8D08E B9BE62 7DB84E 8CC45A 6FAA46 94C868 5E8A3A D9302E A8242A 6E747E B5503C D9705A F0914A F7B05A FFD98A 8A5A86 8A7466 A08A78 C9A86A B8955A D9BC82 A8864E B9704A 8A4A34 F4E2C4 4A6A8A 2F7AC0 72B0DC F9CF94 1E9AC0 C9A27A D9B78E F0C98A C9945A F7DDB0 E8A07A D9CDBE 8A8290 D9A86A A8784A F0CF9A E0CFB4 A8957E D9C4A4 4A5A78 33405E 5E6E8E 7A7A96 6A6A86 5C5C78 1E2A5E 2F3E7E 54529A 8A64A0 C97A9A F2B84A FFE9A0 2A3F78 2F5A4E 4A4A66 171640 241E58 3A2A70 5C3A86 232038 1F5A44 6E6A9A 3E3A6A 4A5A8E 2A335E 6E5A8A 33304A 8A86A0 2F3A6E 1B1B3E 1E4A9A 1E8A3E F7D32E B9AEA0 A2978A').split()
FILES=['base','kit','cities1','cities2']
PAL=list(dict.fromkeys(PAL+[z.upper() for f in FILES for z in re.findall(r"#([0-9A-Fa-f]{6})",open(f'art/{f}.js').read())]))
P=np.array([[int(h[i:i+2],16) for i in(0,2,4)] for h in PAL],float)
def lab(a):
    r,g,b=a[...,0],a[...,1],a[...,2];return np.stack([.3*r+.59*g+.11*b,(r-b)*.6,(g-(r+b)/2)*.75],-1)
PL=lab(P);BAN=[PAL.index(z) for z in ('1D1B1A','4A2F4E','3B2643')]
S=4
def px(img):
    a=np.asarray(img.convert('RGBA'),float);h,w=a.shape[0]//S,a.shape[1]//S
    a=a.reshape(h,S,w,S,4);al=a[...,3:];A=al.mean((1,3));c=(a[...,:3]*al).sum((1,3))/np.maximum(al.sum((1,3)),1)
    d=((lab(c)[:,:,None]-PL)**2).sum(-1);d[:,:,BAN]=1e9;o=P[d.argmin(-1)];o[A[...,0]<=110]=0
    return np.concatenate([o,(A>110)*255.],-1).astype('uint8')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.set_content('<canvas></canvas>');pg.evaluate('window.X={}')
    for f in FILES: pg.add_script_tag(path=f'art/{f}.js')
    meta=pg.evaluate('ART.meta');json.dump(meta,open('art/meta.json','w'),separators=(',',':'))
    for k in sys.argv[1:] or meta:
        two=[]
        for mode in ('bg','fg'):
            u=pg.evaluate("([k,m])=>{ART.mode=m;const c=document.createElement('canvas');c.width=780;c.height=1688;const g=c.getContext('2d');g.scale(4,4);ART['city5_'+k](g);return c.toDataURL()}",[k,mode])
            two.append(px(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))))
        im=Image.fromarray(np.concatenate(two),'RGBA');im.save(f'img/city/{k}.png',optimize=True);print(k,os.path.getsize(f'img/city/{k}.png'))
    b.close()
