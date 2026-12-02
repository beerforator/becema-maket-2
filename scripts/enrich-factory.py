from pathlib import Path
from hashlib import sha256
from lxml import html
import json, re

ROOT=Path(__file__).resolve().parents[1]
namespace={'__file__':str(ROOT/'scripts/import-factory.py')}
exec((ROOT/'scripts/import-factory.py').read_text().split('\ncore = ')[0],namespace)
fetch=namespace['fetch']; local_media=namespace['local_media']; text=namespace['text']
content=json.loads((ROOT/'src/factoryContent.json').read_text())
for p in content['pages']:
    if p['path'] in ['/kompaniya/raskritie_informatsii','/Akcioneram','/kompaniya/prof','/garantiya_i_servis','/kontakty']:
        updated=fetch(p['path'])
        for d in updated['documents']:
            d['local']=local_media(d['source'])
        p['documents']=[d for d in updated['documents'] if d.get('local')]
        print(p['path'],len(p['documents']),'local documents',flush=True)

def cached(p):
    f=Path('/tmp/becema-content-import')/sha256(('https://www.becema.ru'+p+'?lang=ru-RU').encode()).hexdigest()
    return html.fromstring(f.read_bytes().decode('utf-8','replace'))

s=cached('/dealer'); dealers=[]
for el in s.xpath('//*[@data-city and @data-region]'):
    contacts=el.xpath('.//*[contains(@class,"contacts")]')
    contact=text(contacts[0]) if contacts else ''
    emails=el.xpath('.//a[starts-with(@href,"mailto:")]/@href')
    email=emails[0].replace('mailto:','') if emails else (re.findall(r'[\w.+-]+@[\w.-]+\.[a-z]+',contact) or [''])[0]
    dealers.append({'name':text(el.xpath('.//h2')[0]),'region':el.get('data-region'),'city':el.get('data-city'),'sales':el.get('data-dealer')=='True','service':el.get('data-cto')=='True','address':' '.join(el.xpath('.//*[contains(@class,"address")]//text()')).strip(),'contact':contact.replace(email,''),'email':email})
s=cached('/vakansii')
jobs=list(dict.fromkeys(text(el) for el in s.xpath('//*[contains(@class,"NewsSummary")]//li')))
production=[]
s=cached('/kompaniya/tehnologii_i_proizvodstvo')
for img in s.xpath('//*[contains(@class,"grid_18")]//img[@src]'):
    title=img.xpath('preceding::strong[1]')
    production.append({'title':text(title[0]) if title else 'Производство','local':local_media(img.get('src'))})
out={'dealers':dealers,'jobs':jobs,'production':[p for p in production if p['local']]}
(ROOT/'src/corporateContent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
(ROOT/'src/factoryContent.json').write_text(json.dumps(content,ensure_ascii=False,indent=2))
print('DONE',len(dealers),'dealers',len(jobs),'jobs',flush=True)
