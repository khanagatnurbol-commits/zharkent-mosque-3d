import sys, glob
from PIL import Image
d, out = sys.argv[1], sys.argv[2]
fs = sorted(glob.glob(d + '/*.jpg'))
ims = [Image.open(f).resize((360, 640)) for f in fs]
W = Image.new('RGB', (360 * len(ims), 640))
for i, im in enumerate(ims): W.paste(im, (360 * i, 0))
W.save(out)
