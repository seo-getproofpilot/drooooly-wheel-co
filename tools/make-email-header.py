"""Email-signature header: DROOOLY wordmark over a person's name in billet chrome.

    python3 tools/make-email-header.py "Chris" "Owner · Fitment Specialist" assets/email-header-chris.png

Run from the repo root. Gmail can't load web fonts, so the name and title are
baked into the image: the name in the DROOOLY wordmark's own lettering
(tools/droooly_letters.py), the title in Michroma (the site's display face,
OFL — tools/fonts/) in the site blue. Output is
800px wide for a 400px display slot; edges fade to pure black so it floats in
the signature's black header. Upload it through Gmail's image button.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
FONT=os.path.join(os.path.dirname(__file__),'fonts','Michroma-Regular.ttf')
NAME=sys.argv[1].upper(); TITLE=sys.argv[2].upper(); OUT=sys.argv[3]
BLUE=(0x1f,0x7b,0xff)   # --blue in styles.css
W=1920                   # working width; shipped at 800, displayed at 400
# --- wordmark, tight-cropped, floor crushed to true black
wm=np.asarray(Image.open('assets/logo-wordmark.png').convert('RGB')).astype(np.float32)
wm=np.clip((wm-14)*255/241,0,255)
lum=wm.max(axis=2); ys,xs=np.where(lum>20)
wm=Image.fromarray(wm[ys.min():ys.max()+1, xs.min():xs.max()+1].astype(np.uint8))
wm_w=int(W*.86); wm=wm.resize((wm_w,round(wm.size[1]*wm_w/wm.size[0])),Image.LANCZOS)

# --- name in the wordmark's own lettering (tools/droooly_letters.py), same
# chrome as the wordmark, italic and all
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from droooly_letters import render
rgb, al = render(NAME, 64)
mask=Image.fromarray(al); chrome=Image.fromarray(rgb)
mw,mh=mask.size

# --- title: Michroma in the site blue, tracked wide, with the site's kicker
# rule (thin blue line + glow) on both sides
tsize=54; ttrack=0.26
tfont=ImageFont.truetype(FONT,tsize)
tadv=[tfont.getlength(c) for c in TITLE]
tw=int(sum(tadv)+tsize*ttrack*(len(TITLE)-1))
tmask=Image.new('L',(tw+40,tsize*2),0); td=ImageDraw.Draw(tmask); x=10
for c,a in zip(TITLE,tadv):
    td.text((x+1,10),c,font=tfont,fill=255,stroke_width=1,stroke_fill=255); x+=a+tsize*ttrack
tmask=tmask.crop(tmask.getbbox()); tmw,tmh=tmask.size

# --- compose
gap=int(W*.035); top=60
tgap=int(W*.028)
H=top+wm.size[1]+gap+mh+tgap+tmh+top
canvas=Image.new('RGB',(W,H),(0,0,0))
canvas.paste(wm,((W-wm_w)//2,top))
nx=(W-mw)//2; ny=top+wm.size[1]+gap
# soft glow behind the letters so they lift off the black, plus a 1px dark edge
glow=Image.new('L',canvas.size,0); glow.paste(mask,(nx,ny)); glow=glow.filter(ImageFilter.GaussianBlur(14))
canvas=Image.composite(Image.new('RGB',canvas.size,(31,123,255)),canvas,glow.point(lambda v:int(v*.22)))
edge=Image.new('L',canvas.size,0); edge.paste(mask,(nx,ny+3)); 
canvas=Image.composite(Image.new('RGB',canvas.size,(0,0,0)),canvas,edge.point(lambda v:int(v*.8)))
canvas.paste(chrome,(nx,ny),mask)

tx=(W-tmw)//2; ty=ny+mh+tgap
rule=Image.new('L',canvas.size,0); rd=ImageDraw.Draw(rule)
rl=int(W*.045); rgap=int(W*.018); ry=ty+tmh//2
rd.rectangle((tx-rgap-rl,ry-1,tx-rgap,ry+1),fill=255)
rd.rectangle((tx+tmw+rgap,ry-1,tx+tmw+rgap+rl,ry+1),fill=255)
tglow=Image.new('L',canvas.size,0); tglow.paste(tmask,(tx,ty)); tglow=Image.composite(rule,tglow,rule)
tglow=tglow.filter(ImageFilter.GaussianBlur(10)).point(lambda v:int(v*.45))
canvas=Image.composite(Image.new('RGB',canvas.size,BLUE),canvas,tglow)
canvas=Image.composite(Image.new('RGB',canvas.size,BLUE),canvas,rule)
canvas.paste(Image.new('RGB',tmask.size,BLUE),(tx,ty),tmask)

# --- feather to black so it floats
a=np.asarray(canvas).astype(np.float32); h,w,_=a.shape
def ramp(n,band):
    t=np.ones(n,np.float32); r=np.linspace(0,1,band)**1.4; t[:band]=r; t[-band:]=r[::-1]; return t
a*=np.outer(ramp(h,int(top*.9)),ramp(w,int(W*.06)))[...,None]
out=Image.fromarray(a.astype(np.uint8))
ow=800; oh=round(h*ow/w)
out.resize((ow,oh),Image.LANCZOS).save(OUT,optimize=True)
print(OUT,ow,oh)
