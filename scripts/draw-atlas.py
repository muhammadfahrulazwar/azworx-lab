# SPDX-License-Identifier: Apache-2.0
"""Original synthetic celestial plate, not an image of any real planet.
Regenerate with Python, Pillow and NumPy (not runtime dependencies)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
W,H=1000,760
rng=np.random.default_rng(41)
y,x=np.mgrid[0:H,0:W]
cx,cy=532,375
xx,yy=(x-cx)/285,(y-cy)/285
vignette=np.exp(-((xx-.1)**2+(yy+.3)**2)*.65)
img=np.stack([8+9*vignette,15+17*vignette,28+24*vignette],axis=-1)
# Draw a sparse plate grid and tiny stars before the planet.
base=Image.fromarray(np.uint8(img))
draw=ImageDraw.Draw(base)
for k in range(160):
    a,b=int(rng.integers(5,W-5)),int(rng.integers(5,H-5))
    c=int(rng.integers(45,150))
    draw.point((a,b),fill=(c,c,min(255,c+15)))
for r in range(110,450,66):
    draw.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(64,65,60),width=1)
for a in np.arange(0,2*np.pi,np.pi/12):
    draw.line((cx+310*np.cos(a),cy+310*np.sin(a),cx+415*np.cos(a),cy+415*np.sin(a)),fill=(67,64,56),width=1)
draw.line((cx-430,cy,cx+430,cy),fill=(62,61,56))
draw.line((cx,cy-360,cx,cy+360),fill=(62,61,56))
img=np.asarray(base,dtype=float).copy()
# Ring plane, angled to the page; optical bands fade at their edges.
angle=-.32
u=xx*np.cos(angle)+yy*np.sin(angle)
v=-xx*np.sin(angle)+yy*np.cos(angle)
rho=np.sqrt(u*u+(v/.31)**2)
ring=(rho>0.84)&(rho<1.56)
bands=(.6+.14*np.sin(rho*155)+.1*np.sin(rho*330)+.08*np.sin(rho*46))*np.clip((rho-.84)*23,0,1)*np.clip((1.56-rho)*20,0,1)
bands*=1-.7*np.exp(-((rho-1.16)/.024)**2)
lum=np.clip(.74-.25*u+.15*v,.2,1)
ringcol=np.stack([216*lum,184*lum,124*lum],axis=-1)
def composite(mask,alpha,col):
    global img
    a=(mask*alpha)[...,None]; img=img*(1-a)+col*a
composite(ring&(v<0),bands,ringcol)
# Gas giant shader: illuminated sphere, latitude bands and fine turbulent swirls.
r=np.sqrt(xx*xx+yy*yy)/.79
z=np.sqrt(np.clip(1-r*r,0,1))
nx=xx/.79;ny=yy/.79
latitude=(ny*.92+nx*.19+z*.17)
noise=.018*np.sin(nx*24+ny*43)+.012*np.sin(nx*50-ny*29)+.005*rng.normal(size=(H,W))
cloud=.48+.19*np.sin(latitude*23+noise*30)+.1*np.sin(latitude*66+noise*40)+.08*np.sin(latitude*113)
shade=np.clip(-nx*.58-ny*.43+z*.69,0,1)
shade=np.power(shade,.78)
color=np.stack([123+105*cloud,91+104*cloud,64+115*cloud],axis=-1)
color=color*(.09+.91*shade[...,None])+np.stack([7+3*z,14+9*z,28+22*z],axis=-1)*(1-shade[...,None])
rim=np.exp(-((r-.985)/.013)**2)*np.clip((-nx-ny)*.6+.35,0,1)
color+=rim[...,None]*np.array([70,95,118])
composite(r<=1,np.clip((1-r)*260,0,1),color)
composite(ring&(v>=0),bands,ringcol)
out=Image.fromarray(np.uint8(np.clip(img,0,255)))
out.save(Path(__file__).resolve().parents[1]/'src/app/assets/celestial-plate.webp',quality=85,method=6)
