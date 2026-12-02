from pathlib import Path
import re,json,subprocess,hashlib,io
from urllib.parse import quote,urljoin
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
root=Path(__file__).resolve().parents[1]
html=Path('/tmp/becema-gallery.html').read_text()
items=re.findall(r'<img src="(/getattachment/[^"?]+)\?maxsidesize=150" alt="([^"]+)"',html)
def download(item):
 path,alt=item;url='https://www.becema.ru'+quote(path,safe='/-._')
 result=subprocess.run(['curl','-L','--fail','--silent','--show-error','--max-time','30',url],capture_output=True)
 if result.returncode:return None
 try:
  im=Image.open(io.BytesIO(result.stdout));w,h=im.size
 except:return None
 if w<900:return None
 name='gallery-original-'+hashlib.sha256(url.encode()).hexdigest()[:12]+'.jpg'
 (root/'public/content'/name).write_bytes(result.stdout)
 return dict(local='/content/'+name,alt=alt,width=w,height=h,source=url)
with ThreadPoolExecutor(max_workers=6) as pool: photos=[p for p in pool.map(download,items) if p]
p=root/'src/siteContent.json';data=json.loads(p.read_text());page=next(p for p in data['pages'] if p['path']=='/kompaniya/photo-galereya');page['images']=[{k:v for k,v in p.items() if k!='source'} for p in photos];p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
(root/'public/content/gallery-originals-manifest.json').write_text(json.dumps(photos,ensure_ascii=False,indent=2))
print([(p['alt'],p['width'],p['height']) for p in photos])
