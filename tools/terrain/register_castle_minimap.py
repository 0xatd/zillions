#!/usr/bin/env python3
"""Register a private 1920x1080 reference frame into portable terrain classes.
Usage: python3 tools/terrain/register_castle_minimap.py FRAME OUTPUT_JS [EARLY_MINIMAP_DIRECTORY]
Only derived class rows are emitted; no video/screenshot is copied into assets.
This is a low-resolution hypothesis, NOT recovered Warcraft pathing data.
"""
import sys,json,hashlib
from pathlib import Path
from PIL import Image,ImageFilter
source=Image.open(sys.argv[1]).convert('RGB')
im=source.crop((313,820,503,1058))
frame_hashes=[]
if len(sys.argv)>3:
 import numpy as np, warnings
 files=sorted(Path(sys.argv[3]).glob('*.png'))
 frames=np.stack([np.asarray(Image.open(f).convert('RGB')).astype(float) for f in files])
 r,g,b=frames[:,:,:,0],frames[:,:,:,1],frames[:,:,:,2]
 valid=~(((r>125)&(g>115))|((r>100)&(r>g*1.5))|((g>115)&(g>r*1.3))|((b>120)&(b>g*1.3)))
 frames[~valid]=np.nan
 with warnings.catch_warnings():
  warnings.simplefilter('ignore'); median=np.nanmedian(frames,axis=0)
 median=np.where(np.isnan(median),np.asarray(im),median).astype('uint8')
 im=Image.fromarray(median)
 frame_hashes=[hashlib.sha256(f.read_bytes()).hexdigest() for f in files]
original=im.copy()
# Permanent UI occlusions: yellow house icons. Transient camera/ping pixels
# are recovered by the temporal sample pool when supplied.
# Interpolate only these masks. The associated cells remain explicitly uncertain.
boxes=[(0,11,15,29),(0,88,15,108),(0,104,7,119),(72,57,89,81),(108,79,126,97),(140,103,159,121),(64,144,85,161),(78,176,98,194)]
mask=set()
for x0,y0,x1,y1 in boxes:
 for y in range(y0,y1):
  for x in range(x0,x1):mask.add((x,y))
# Reconstruct hidden color only from the nearest unmasked border (unknown).
for x,y in sorted(mask):
 for r in range(1,50):
  samples=[(a,b) for a,b in [(x-r,y),(x+r,y),(x,y-r),(x,y+r)] if 0<=a<190 and 0<=b<238 and (a,b) not in mask]
  if samples:
   vals=[original.getpixel((a,b)) for a,b in samples]
   im.putpixel((x,y),tuple(sorted(v[c] for v in vals)[len(vals)//2] for c in range(3)));break
im=im.filter(ImageFilter.MedianFilter(3))
rows=[]
for y in range(238):
 row=''
 for x in range(190):
  r,g,b=im.getpixel((x,y))
  if b>g*1.10 and b>r*1.15:ch='w'
  elif g<47 or (r<g*.62 and g<65):ch='f'
  elif r>g*1.16 and r>50:ch='s'
  elif r>g*.82 and r>42:ch='p'
  else:ch='g'
  row+=ch
 rows.append(row)
meta={'frameSha256':hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest(),'crop':[313,820,190,238],'pixelClasses':'g=grass,f=barrier hypothesis,w=water,s=sand,p=path','maskedRects':boxes,'source':'clip-01 early minimap temporal median, 44 samples at 5-second intervals; recording 30:43–34:18', 'temporalFrameHashes':frame_hashes,'resolution':[190,238]}
open(sys.argv[2],'w').write('// Derived reference registration. Regenerate with tools/terrain/register_castle_minimap.py.\nexport const CASTLE_RASTER_META = '+json.dumps(meta)+';\nexport const CASTLE_RASTER = '+json.dumps(rows,indent=0)+';\n')
