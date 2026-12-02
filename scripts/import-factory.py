"""Import public factory facts and local media for the presentation prototype.

No forms are submitted. Official text is condensed for presentation; original
sources are retained in the private content manifest, not as outbound UI links.
"""
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote, quote
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import subprocess, json, re, time
from lxml import html

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path('/tmp/becema-content-import')
MEDIA = ROOT / 'public/content'
CACHE.mkdir(exist_ok=True)
MEDIA.mkdir(exist_ok=True)
BASE = 'https://www.becema.ru'

def path(url):
    p = unquote(urlsplit(urljoin(BASE,url)).path).rstrip('/') or '/'
    return p

def remote(url):
    url = urljoin(BASE,url)
    return quote(url, safe=':/?=&%+,-._()')

def get(url):
    key = sha256(url.encode()).hexdigest()
    cache = CACHE / key
    if not cache.exists():
        r = subprocess.run(['curl','-L','--fail','--silent','--show-error','--max-time','35', remote(url)],capture_output=True)
        if r.returncode: raise RuntimeError(r.stderr.decode()[:150])
        cache.write_bytes(r.stdout)
    return cache.read_bytes()

def text(el): return ' '.join(el.text_content().split())

def local_media(url):
    url = urljoin(BASE,url)
    if urlsplit(url).hostname not in ['www.becema.ru','becema.ru']: return None
    try:
        b = get(url)
        if len(b) > 25_000_000: return None
        if b.startswith(b'%PDF'): ext = '.pdf'
        elif b.startswith(b'\x89PNG'): ext = '.png'
        elif b.startswith(b'\xff\xd8'): ext = '.jpg'
        elif b.startswith(b'GIF8'): ext = '.gif'
        elif b.startswith(b'RIFF'): ext = '.webp'
        elif b.startswith(b'PK'): ext = '.docx' if 'doc' in url.lower() else '.zip'
        elif b.startswith(b'\xd0\xcf'): ext = '.doc'
        else: return None
        name = sha256(url.encode()).hexdigest()[:16] + ext
        (MEDIA / name).write_bytes(b)
        return '/content/' + name
    except Exception as e:
        print('MEDIA FAILED',url,str(e),flush=True)
        return None

def fetch(p):
    s = html.fromstring(get(BASE+p+'?lang=ru-RU').decode('utf-8','replace'))
    hs = s.xpath('//h1')
    if not hs: raise RuntimeError('No heading: '+p)
    h = hs[0]
    ancestors = [a for a in h.iterancestors() if 'grid_18' in (a.get('class') or '').split()]
    main = ancestors[0] if ancestors else h.getparent()
    if len(text(main)) < 70:
        main = h.getparent().getparent()
    crumb=s.xpath('//div[contains(@class,"breadcrumbs")]//a/@href')
    navigation=[{'label':text(a),'path':path(a.get('href'))} for a in s.xpath('//*[contains(@class,"grid_6")]//a[@href]') if text(a)]
    if p in ['/avtospetstekhnika','/tekhnologicheskoe-oborudovanie','/dorozhno-stroitelnaya-tekhnika']:
        for a in list(main.xpath('.//*[contains(@class,"pager")]//a[@href]'))[:9]:
            try:
                extra=html.fromstring(get(urljoin(BASE,a.get('href'))).decode('utf-8','replace'))
                for row in extra.xpath('//*[contains(@class,"product-list-item")]'): main.append(row)
            except Exception: pass
    for el in main.xpath('.//script|.//style|.//form|.//div[contains(@class,"breadcrumbs")]'):
        el.drop_tree()
    title = text(h)
    kind = 'product' if main.xpath('.//*[contains(@class,"product-content")]') else 'page'
    specs = []
    for tr in main.xpath('.//table//tr'):
        cells = [text(td) for td in tr.xpath('./td|./th')]
        if len(cells)==2 and cells[0] and cells[1]: specs.append(cells)
    paragraphs=[]
    for el in main.xpath('.//p|.//li|.//*[contains(@class,"product-info")]'):
        if el.xpath('.//table|.//p|.//li'): continue
        t=text(el)
        if len(t)>35 and t not in paragraphs: paragraphs.append(t)
    # Keep concise presentation copy; technical tables retain factual data.
    words=0; description=[]
    for t in paragraphs:
        n=len(t.split())
        if words+n > 175:
            remaining=175-words
            if remaining>18: description.append(' '.join(t.split()[:remaining]).rstrip(' ,;:')+'…')
            break
        description.append(t); words+=n
    links=[]; docs=[]; images=[]
    for a in main.xpath('.//a[@href]'):
        u=urljoin(BASE,a.get('href'))
        t=text(a) or ' '.join(a.xpath('.//img/@alt')) or a.get('title','')
        if urlsplit(u).hostname not in ['becema.ru','www.becema.ru']: continue
        pp=path(u)
        if re.search(r'\.(pdf|docx?|xlsx?|zip)$',pp,re.I) or pp.lower().startswith(('/files/','/faily/')) or '/getattachment/' in pp.lower() or ('/getmetafile/' in pp.lower() and not a.xpath('.//img')):
            docs.append({'label':t or unquote(pp.split('/')[-1]),'source':u})
        elif not re.search(r'\.(jpg|png|gif|jpeg|aspx)$',pp,re.I) and not pp.lower().startswith(('/getmetafile','/cms','/en-gb')) and t:
            if pp!=p and not any(x['path']==pp for x in links): links.append({'label':t,'path':pp})
    for row in main.xpath('.//*[@onclick]'):
        match=re.search(r"window.location\s*=\s*'([^']+)'",row.get('onclick',''))
        if match:
            pp=path(match.group(1))
            if not any(x['path']==pp for x in links): links.append({'label':text(row),'path':pp})
    for im in main.xpath('.//img[@src]'):
        u=im.get('src')
        if any(x in u.lower() for x in ['button','icon','logo','captcha']): continue
        if u not in [i['source'] for i in images]: images.append({'source':u,'alt':im.get('alt','')})
    headings=[text(el) for el in main.xpath('.//h2|.//h3') if text(el) not in ['Фотографии','Описание','Технические характеристики']]
    return {'path':p,'source':BASE+p,'title':title,'kind':kind,'paragraphs':description,'headings':headings,'specs':specs,'links':links,'documents':docs,'images':images,'breadcrumbs':crumb,'navigation':navigation}

core = ['/Main','/Catalog','/o-kompanii','/kompaniya/istoriya','/kompaniya/termoobrabotka','/kompaniya/photo-galereya','/kompaniya/tehnologii_i_proizvodstvo','/kompaniya/sertifikaty-i-otts','/kompaniya/raskritie_informatsii','/Akcioneram','/kompaniya/prof','/dealer','/sklad','/garantiya_i_servis','/vakansii','/kontakty','/partners','/news','/novosti','/politika-konfidencialnosti','/polzovatelskoe-soglashenie','/cookies','/soglasie','/sitemap']
roots=['/avtospetstekhnika','/dorozhno-stroitelnaya-tekhnika','/tekhnologicheskoe-oborudovanie','/hydraulicfracturing-oborudovanie']
pages={}; failed=[]

def batch(paths):
    pending=[p for p in dict.fromkeys(paths) if p not in pages and p not in failed]
    def run(p):
        try: return p,fetch(p),None
        except Exception as e: return p,None,str(e)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for p,data,err in pool.map(run,pending):
            if data:
                pages[p]=data
                print('PAGE',len(pages),p,data['kind'],flush=True)
            else:
                failed.append(p); print('FAILED',p,err,flush=True)

batch(core+roots)
catalog_paths=set(roots)
catalog=pages.get('/Catalog',{})
catalog_paths.update(l['path'] for l in catalog.get('links',[]))
for d in list(pages.values()):
    if d['path'] in roots: catalog_paths.update(l['path'] for l in d.get('navigation',[]))
for depth in range(4):
    batch(sorted(catalog_paths))
    new=set()
    for p in list(catalog_paths):
        d=pages.get(p)
        if d and d['kind']!='product':
            for l in d['links']:
                q=l['path']
                if q not in core and not q.startswith(('/politika','/soglasie','/cookies','/Main','/en-GB','/sitemap')): new.add(q)
    catalog_paths.update(new)
    if not any(p not in pages and p not in failed for p in new): break
    if len(catalog_paths)>350: break

# News and corporate documents that are linked from the source, one level deep.
more=[]
for p in ['/news','/novosti','/kompaniya/raskritie_informatsii','/Akcioneram','/kompaniya/prof','/sitemap']:
    for l in pages.get(p,{}).get('links',[]):
        q=l['path']
        if any(x in q.lower() for x in ['antikorr','anti-korr','novost','/news/','/akcioner','spets-otsenka']): more.append(q)
batch(more[:45])

print('LOCALISING MEDIA',len(pages),flush=True)
for i,(p,d) in enumerate(pages.items()):
    limit=3 if d['kind']=='product' else 10
    if p=='/sitemap': limit=0
    for im in d['images'][:limit]: im['local']=local_media(im['source'])
    d['images']=[im for im in d['images'][:limit] if im.get('local')]
    for doc in d['documents'][:30]: doc['local']=local_media(doc['source'])
    d['documents']=[doc for doc in d['documents'] if doc.get('local')]
    if i%15==0: print('MEDIA',i,'/',len(pages),flush=True)

out={'retrieved':'2026-12-02','base':BASE,'pages':list(pages.values()),'catalogPaths':sorted(catalog_paths),'failed':failed}
(ROOT/'src/factoryContent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('DONE',len(pages),'pages',sum(d['kind']=='product' for d in pages.values()),'products',len(list(MEDIA.iterdir())),'assets',flush=True)
