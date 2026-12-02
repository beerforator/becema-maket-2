"""Prepare the compact browser dataset and qualify grouped technical labels."""
from pathlib import Path
from hashlib import sha256
from lxml import html
import json
ROOT=Path(__file__).resolve().parents[1]
raw=json.loads((ROOT/'src/factoryContent.json').read_text())
roots=['/avtospetstekhnika','/dorozhno-stroitelnaya-tekhnika','/tekhnologicheskoe-oborudovanie','/hydraulicfracturing-oborudovanie']
pages=[]
for p in raw['pages']:
    if p['path'].startswith('/en-GB/'): continue
    item={k:p.get(k,[]) for k in ['path','title','kind','paragraphs','specs','links','images','documents','breadcrumbs']}
    item['images']=[{'local':i['local'],'alt':i['alt']} for i in p['images']]
    item['documents']=[{'local':i['local'],'label':i['label']} for i in p['documents']]
    if p['path'] in roots:item['navigation']=p.get('navigation',[])
    if p['kind']=='product':
        f=Path('/tmp/becema-content-import')/sha256(('https://www.becema.ru'+p['path']+'?lang=ru-RU').encode()).hexdigest()
        if f.exists():
            s=html.fromstring(f.read_bytes().decode('utf-8','replace'))
            specs=[];group=''
            for row in s.xpath('//*[contains(@class,"product-content")]//table//tr'):
                cells=[' '.join(c.text_content().split()) for c in row.xpath('./td|./th')]
                if len(cells)==1 and cells[0]:group=cells[0].rstrip(':');continue
                if len(cells)==2 and cells[0] and cells[1]:
                    label,value=cells
                    if label.startswith('-') and group:label=group+' — '+label.lstrip('- ')
                    elif not label.startswith('-'):group=label.rstrip(':') if label.endswith(':') else ''
                    specs.append([label,value])
            if specs:item['specs']=specs
    if p['kind']=='product' and not item['specs'] and not item['paragraphs']:item['needsSpecification']=True
    pages.append(item)
out={'retrieved':raw['retrieved'],'catalogPaths':raw['catalogPaths'],'pages':pages}
(ROOT/'src/siteContent.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('Prepared',len(pages),'pages',len((ROOT/'src/siteContent.json').read_bytes()),'bytes')
