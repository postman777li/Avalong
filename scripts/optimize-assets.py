from pathlib import Path
from PIL import Image
import re,base64,io,json,hashlib
root=Path(__file__).resolve().parents[1]
for p in (root/'web/public/assets/roles').glob('*.svg'):
    s=p.read_text(encoding='utf-8'); m=re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)',s)
    if m:
        im=Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('RGB');out=io.BytesIO();im.save(out,'JPEG',quality=86,optimize=True)
        s=s[:m.start()]+'data:image/jpeg;base64,'+base64.b64encode(out.getvalue()).decode()+s[m.end():];p.write_text(s,encoding='utf-8')
print('Compressed embedded art at original dimensions; no rescaling or repainting.')
