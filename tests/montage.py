import sys,glob,os
from PIL import Image,ImageDraw
tags=sys.argv[1:]
names=['barca','nike_barca','nike_barca_small','bayern','wiesn','cheetos','carhartt','nuptse_black','nuptse_red']
src={'barca':'/mnt/user-data/uploads/3d3b064e-image.png','nike_barca':'/tmp/t/nk.png','nike_barca_small':'/tmp/t/nk2.png','bayern':'/tmp/t/fcb_real.png','wiesn':'/tmp/t/wz0.png','cheetos':'/tmp/t/pj2.png','carhartt':'/tmp/t/cj.png','nuptse_black':'/tmp/t/np3.png','nuptse_red':'/tmp/t/nr.png'}
H=300;rows=[]
for n in names:
  ims=[Image.open(src[n]).convert('RGB')]+[Image.open(f'/tmp/reg/{t}/{n}.png').convert('RGB') if os.path.exists(f'/tmp/reg/{t}/{n}.png') else Image.new('RGB',(200,300),'grey') for t in tags]
  ims=[i.resize((int(i.width*H/i.height),H)) for i in ims];w=sum(i.width for i in ims)+10*len(ims)
  r=Image.new('RGB',(w,H),'white');x=0
  for i in ims: r.paste(i,(x,0));x+=i.width+10
  rows.append(r)
half=(len(rows)+1)//2
for part,rs in enumerate([rows[:half],rows[half:]]):
  W=max(r.width for r in rs);M=Image.new('RGB',(W,sum(r.height+8 for r in rs)),'white');y=0
  for r in rs: M.paste(r,(0,y));y+=r.height+8
  M.save(f'/tmp/reg/montage_{"_".join(tags)}_{part}.png')
