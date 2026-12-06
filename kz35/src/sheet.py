import sys
from PIL import Image
fs=sys.argv[2:];ims=[Image.open(f'out/stills/f_{float(t):.2f}.jpg') for t in fs]
s=Image.new('RGB',(540*len(ims),960))
for i,im in enumerate(ims): s.paste(im.resize((540,960)),(i*540,0))
s.save(sys.argv[1],quality=85)
