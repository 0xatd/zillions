"""Plot actual map occupancy, gate and returned AI positions; north is up."""
from pathlib import Path
import json,os
from PIL import Image,ImageDraw,ImageFont
out=Path(os.environ['QA_OUTPUT']);data=json.loads((out/'gate-towers.json').read_text())
f=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for ref,s in data.items():
 im=Image.new('RGB',(1180,660),'#172124');d=ImageDraw.Draw(im)
 d.text((22,12),ref+'  /  '+('Last Assembly' if ref=='P12' else 'White Ledger')+'    ·    Gate placement audit',font=f(25),fill='white')
 d.text((22,51),'Blue: tower ID     Gold: mine (Deep Mine upgrade)     White: wall     Green: gate     Red: first attacker’s sampled path',font=f(17),fill='#dddcca')
 for panel,(v,r) in enumerate(s['versions'].items()):
  x0,z0,x1,z1=s['range'];scale=min(13,535/(x1-x0+1),470/(z1-z0+1))
  sx=25+panel*586;sz=130
  def P(x,z):return (sx+(x-x0)*scale,sz+(z-z0)*scale)
  def tile(x,z,w,h,color):
   a,b=P(x,z);d.rectangle([a,b,a+w*scale-1,b+h*scale-1],fill=color)
  d.text((sx,95),('Before' if v=='before' else 'After · purchased towers / live approach'),font=f(19),fill='white')
  for iz,row in enumerate(s['map']):
   for ix,c in enumerate(row):tile(x0+ix,z0+iz,1,1,'#354346' if c=='#' else '#667357')
  for x,z,gate in r['walls']:tile(x,z,1,1,'#72e4a3' if gate else '#ebede1')
  hx,hz=r['hq'];tile(hx-2,hz-2,4,4,'#324b51');d.text(P(hx-1.8,hz-.65),'Keep',font=f(13),fill='white')
  mine=r['mine'];tile(mine['x'],mine['z'],2,2,'#ecbc64');d.text(P(mine['x']+.4,mine['z']+.25),'M',font=f(14),fill='#331f00')
  for t in r['ts']:
   tile(t['x'],t['z'],2,2,'#1b6192');d.text(P(t['x']+.2,t['z']+.24),str(t['id']),font=f(13),fill='white')
  for raid in r['drills']:
   pts=[P(*pair) for pair in raid['track']]; 
   if len(pts)>1:d.line(pts,fill='#f08979',width=4)
   x,y=P(*raid['from']);d.ellipse([x-4,y-4,x+4,y+4],fill='#ff7169')
 d.text((25,620),'P12: both gates closed; mine is an outside expansion.' if ref=='P12' else 'P11: two directional defenses, not an enclosure. The northern mine remains accessible around the walls.',font=f(18),fill='#eee7ce')
 im.save(out/(ref+'-annotated.png'))
