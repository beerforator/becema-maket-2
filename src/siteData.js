import snapshot from './siteContent.json';
import {deliveryImage,drawingAsset} from './imageAssets';
import {sitePath} from './sitePaths';

export const base = sitePath('/experience');
export const href = (part = '') => base + (part ? '/' + part.replace(/^\//, '') : '');
export const normal = value => decodeURIComponent(value || '').replace(/[?#].*$/, '').replace(/\/$/, '').replace(/^\/(ru-RU|en-GB)/i, '').toLowerCase() || '/';
const alphabet = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
export const slug = value => value.toLowerCase().split('').map(c => alphabet[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const all = snapshot.pages.filter(p => !p.path.startsWith('/en-GB/'));
export const sourcePages = new Map(all.map(p => [normal(p.path), p]));
export const source = path => sourcePages.get(normal(path));
const seen = new Set();
export const models = all.filter(p => {
  if (p.kind !== 'product' || seen.has(p.title)) return false;
  seen.add(p.title); return true;
});
export const news = all.filter(p => p.path.startsWith('/novosti/')).slice(0, 20);
export const modelIndex = name => name.match(/(?:БЦМ|СМЦ|ТА|ТЦ|СП|К|М)[–-]?\s?\d+(?:[.,-][\dA-Za-zА-Яа-я]+)*[A-Za-zА-Яа-я]*(?:\([А-Яа-я]+\))?/u)?.[0]?.replace('–', '-') || name;
export const brief = p => p?.paragraphs?.filter(t => !t.startsWith('Купить') && !t.startsWith('Звоните') && !t.endsWith(':') && !/85-лет|более\s+85/i.test(t) && !p.specs?.some(([label,value])=>(label+value).replace(/\s/g,'')===t.replace(/\s/g,''))).slice(0, 3) || [];

export const directions = [
  {id:'auto', title:'Автоспецтехника', source:'/avtospetstekhnika', question:'Для какого груза нужна техника?', description:'Перевозка жидких, газообразных и сыпучих грузов. Самосвалы и специальные проекты.', image:'/experience/equipment-v2/tipper-becema.png', hero:'tanker', choices:[['Светлые нефтепродукты','/benzovozy'],['Битум','/bitumovozy'],['Цемент','/cementovoz'],['Газ','/gazovozy'],['Сыпучие грузы','/samosvaly']]},
  {id:'road', title:'Дорожная и коммунальная техника', source:'/dorozhno-stroitelnaya-tekhnika', question:'Какую работу предстоит выполнить?', description:'Ямочный ремонт, отсыпка обочин, укладка асфальта и уборка дорог.', image:'/experience/equipment-v2/loader-bcm-73-becema.png', hero:'loader', choices:[['Отсыпка обочин','/dorozhno-stroitelnaya-tekhnika/otsypka-obochin'],['Ямочный ремонт','/dorozhno-stroitelnaya-tekhnika/yamochnyi-remont-asfaltobetonnogo-pokrytiya'],['Уборка улиц','/dorozhno-stroitelnaya-tekhnika/podmetalno-vakumnye-mashiny'],['Работа с асфальтом','/dorozhno-stroitelnaya-tekhnika/termos-bunkery']]},
  {id:'tech', title:'Технологическое оборудование', source:'/tekhnologicheskoe-oborudovanie', question:'Для какого этапа производства?', description:'Транспортирование, загрузка и хранение материалов для промышленности.', image:'/experience/equipment-v2/conveyor-smc-611b-becema.png', hero:'conveyor', choices:[['Транспортирование','/konveiery'],['Загрузка','/zagruzochnoe-oborudovanie'],['Пневмотранспорт','/pnevmotransport'],['Хранение','/tekhnologicheskoe-oborudovanie/oborudovanie-dlya-khraneniya-sypuchikh-materialov']]},
  {id:'frac', title:'Оборудование для ГРП', source:'/hydraulicfracturing-oborudovanie', question:'Оборудование для работы в составе комплекса ГРП', description:'Подача проппанта и гидратационные установки для нефтяных и газовых скважин.', image:'/experience/equipment-v2/proppant-bcm-125-1-becema.png', hero:'proppant', choices:[]},
];

export const companyPages = [
 ['company','О компании','/o-kompanii'],['history','История','/kompaniya/istoriya'],['services','Услуги','/kompaniya/termoobrabotka'],['gallery','Фотогалерея','/kompaniya/photo-galereya'],['production','Технологии и производство','/kompaniya/tehnologii_i_proizvodstvo'],['certificates','Сертификаты и ОТТС','/kompaniya/sertifikaty-i-otts'],['disclosure','Раскрытие информации','/kompaniya/raskritie_informatsii'],['shareholders','Акционерам','/Akcioneram'],['anticorruption','Антикоррупционная политика',null],['union','Профсоюз','/kompaniya/prof'],
];
export const otherPages = [['dealers','Дилеры','/dealer'],['stock','Склад','/sklad'],['service','Сервис','/garantiya_i_servis'],['careers','Вакансии','/vakansii'],['news','Новости','/novosti'],['contacts','Контакты','/kontakty'],['partners','Партнёры и клиенты','/partners'],['privacy','Политика обработки персональных данных','/politika-konfidencialnosti'],['consent','Согласие на обработку персональных данных','/soglasie'],['cookies','Политика использования cookies','/cookies'],['terms','Пользовательское соглашение','/polzovatelskoe-soglashenie']];
export const documentsPages = new Set(['certificates','disclosure','shareholders']);
const simpleRoutes = new Map([...companyPages,...otherPages].filter(p=>p[2]).map(([key,,p])=>[normal(p),href(key)]));
const directionRoutes = new Map(directions.map(d=>[normal(d.source),href('catalog/'+d.id)]));
const modelRoutes = new Map(models.map(p=>[normal(p.path),href('models/'+slug(p.path.split('/').pop()))]));
const newsRoutes = new Map(news.map(p=>[normal(p.path),href('news/'+slug(p.path.split('/').pop()))]));

export function urlFor(value) {
  const p = typeof value === 'string' ? value : value.path;
  const key=normal(p);
  if (key==='/' || key==='/main') return href();
  if (key==='/catalog') return href('catalog');
  if (key==='/sitemap') return href('sitemap');
  return simpleRoutes.get(key) || directionRoutes.get(key) || modelRoutes.get(key) || newsRoutes.get(key) || href('catalog/'+slug(p));
}
export function getPageForRoute(route) {
  return all.find(p => urlFor(p)===route);
}
export function directionFor(page) {
  const p = normal(page?.path), crumbs=(page?.breadcrumbs || []).map(normal);
  return directions.find(d=>crumbs.includes(normal(d.source))) || directions.find(d=>p.startsWith(normal(d.source))) ||
    directions.find(d=>d.id==='tech' && /^\/(konveiery|nasosy|pnevmotransport|pereklyuchateli|tsepi|elevatory|zagruzochnoe)/.test(p)) || directions[0];
}
export function childrenOf(page) {
  if (!page) return [];
  const result = page.links.map(l=>source(l.path)).filter(Boolean);
  return [...new Map(result.map(p=>[p.title,p])).values()].filter(p=>p.path!==page.path && !p.path.startsWith('/en-GB') && isCatalogPage(p));
}
export const isCatalogPage = p => p.kind==='product' || directions.some(d=>normal(d.source)===normal(p.path)) || (p.breadcrumbs||[]).some(c=>normal(c)==='/catalog');
export function modelsOf(page) {
  const own = childrenOf(page).filter(p=>p.kind==='product');
  if (own.length) return own;
  const parent=normal(page?.path);
  return models.filter(p=>normal(p.path).startsWith(parent+'/') || (p.breadcrumbs||[]).some(c=>normal(c)===parent));
}
export function categoriesFor(direction) {
  const nav=source(direction.source)?.navigation || [];
  let active=false; const result=[];
  for(const link of nav) {
    if(directions.some(d=>normal(d.source)===normal(link.path))) { active=normal(direction.source)===normal(link.path); continue; }
    const item=source(link.path);
    if(active && item && item.kind!=='product' && isCatalogPage(item) && !result.some(p=>p.title===item.title)) result.push(item);
  }
  return result.length ? result : childrenOf(source(direction.source)).filter(p=>p.kind!=='product');
}

const find = regex => models.find(p=>regex.test(p.title));
const tanker=find(/БЦМ[-–]110[.,]1/), loader=find(/БЦМ[-–]73\b/), conveyor=find(/СМЦ[-–]611/), proppant=find(/БЦМ[-–]125[.,]1/);
export const heroProducts = {
 tanker:{id:'tanker',name:'БЦМ-110.1',description:'Полуприцеп-цистерна для светлых нефтепродуктов',image:'/experience/tanker.png',page:tanker,category:source('/benzovozy/polupritsepy-cisterny'),fact:'Полезная вместимость',value:'32 м³',ratio:2.05,nodes:[
   {id:'bogie',x:61,y:77,title:'Трёхосная тележка',fact:'Максимальная нагрузка на тележку',value:'22 000 кг',text:'Три оси с пневматической подвеской передают нагрузку от рамы на дорогу.',scale:1.7,rx:24,ry:25},
   {id:'tank',x:43,y:36,title:'Алюминиевая ёмкость',fact:'Полезная вместимость',value:'32 м³',text:'Алюминиевый корпус для светлых нефтепродуктов. Предусмотрены верхний и нижний налив.',scale:1.65,rx:33,ry:28}]},
 loader:{id:'loader',name:'БЦМ-73',description:'Оборудование для отсыпки обочин',image:'/experience/equipment-v3/loader-bcm-73-becema.png',page:loader,category:source('/dorozhno-stroitelnaya-tekhnika/otsypka-obochin'),fact:'Производительность',value:'до 180 т/ч',ratio:1.96,nodes:[{id:'hopper',x:31,y:64,title:'Распределяющий узел',fact:'Производительность',value:'до 180 т/ч',text:'Формирует обочину из гравия, щебня, песка или асфальтобетонной крошки за один проход.',scale:1.4,rx:32,ry:28}]},
 conveyor:{id:'conveyor',name:'СМЦ-611Б',description:'Стационарный пластинчатый конвейер',image:'/experience/equipment-v3/conveyor-smc-611b-becema.png',page:conveyor,category:source('/konveiery/konveiery-plastinchatye'),fact:'Ширина настила',value:'400–1200 мм',ratio:2.1,nodes:[{id:'apron',x:35,y:46,title:'Пластинчатый настил',fact:'Исполнения по ширине настила',value:'400–1200 мм',text:'Соединённые металлические пластины образуют несущую поверхность. Завод выпускает шесть вариантов ширины настила.',scale:2.1,rx:24,ry:23}]},
 proppant:{id:'proppant',name:'БЦМ-125.1',description:'Машина подачи сыпучих материалов — проппантовоз',image:'/experience/equipment-v3/proppant-bcm-125-1-becema.png',page:proppant,category:source('/hydraulicfracturing-oborudovanie'),fact:'Полезный объём сосуда',value:'33 м³',ratio:2.18,nodes:[{id:'body',x:61,y:38,title:'Трёхотсечный кузов',fact:'Полезный объём сосуда',value:'33 м³',text:'Три отсека служат для перевозки и подачи проппанта в приёмную ванну блендера комплекса ГРП.',scale:1.75,rx:32,ry:29}]},
};
for (const product of Object.values(heroProducts)) {
  product.drawing = drawingAsset(product.image);
  product.image = deliveryImage(product.image);
}

// Select values from the imported factory specification, with its original units.
export function keyFactsFor(page) {
  const hero=heroFor(page);
  const patterns={tanker:[[/Полезный объем/,'Полезная вместимость',' м³'],[/на дорогу через тележку/,'Макс. нагрузка на тележку',' кг'],[/^Материал$/,'Материал цистерны'],[/^Подвеска$/,'Подвеска']],
    loader:[[/^Производительность/,'Производительность',' т/ч'],[/^Объем бункера/,'Объём бункера',' м³'],[/Ширина укладки/,'Макс. ширина укладки',' мм'],[/^Выход материала/,'Выход материала']],
    conveyor:[[/^Производительность/,'Производительность',' т/ч'],[/^Ширина настила/,'Ширина настила',' мм'],[/^Температура/,'Макс. температура материала',' °C'],[/^Мощность привода/,'Мощность привода',' кВт']],
    proppant:[[/Полезный объем/,'Полезный объём',' м³'],[/отсек/i,'Число отсеков'],[/Полная масса/,'Полная масса',' кг'],[/Масса снаряженного/,'Снаряжённая масса',' кг']]};
  const selected=(patterns[hero?.id]||[]).map(([pattern,label,unit=''])=>{
    const spec=page.specs?.find(([key])=>pattern.test(key));
    return spec?[label,spec[1]+unit]:null;
  }).filter(Boolean);
  return selected.length?selected:page.specs?.slice(0,4)||[];
}

export function heroFor(page) {
  return Object.values(heroProducts).find(p=>p.page?.title===page?.title);
}
export function imageFor(page) {
  const h=heroFor(page); if(h) return h.image;
  if(normal(page?.path)==='/samosvaly/shacman' || normal(page?.path)==='/samosvaly') return '/experience/equipment-v2/tipper-becema.png';
  return page?.images?.[0]?.local;
}
export const contentAudit = {date:snapshot.retrieved,models:models.length,pages:all.length};
