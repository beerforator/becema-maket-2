import {sitePath,appPath} from './sitePaths';
import React, { useEffect, useState } from 'react';
import LightIntro from './LightIntro';
import ExperienceProduct, { prepareDrawing } from './ExperienceProduct';
import { directions, products, sections } from './experienceData';
import './experience.css';

const visitKey = 'becema-experience-intro-v2-seen';
function reducedMotion() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
function hasVisited() {
  try { return sessionStorage.getItem(visitKey) === '1'; } catch { return false; }
}
function rememberVisit() {
  try { sessionStorage.setItem(visitKey, '1'); } catch { /* A blocked store only repeats the intro next time. */ }
}
function Header({ Logo }) {
  return <header className="ex-header"><Logo href={sitePath('/experience')} /><nav aria-label="Навигация"><a href={sitePath('/experience')}>Продукция</a><a href="https://www.becema.ru/o-kompanii">Завод</a><a href="https://www.becema.ru/garantiya_i_servis">Сервис</a><a href="https://www.becema.ru/kontakty">Контакты ↗</a></nav></header>;
}
function CatalogSection({ section, Logo }) {
  const data = sections[section] || sections.auto;
  const product = products[data.product];
  return <main className="ex-catalog"><Header Logo={Logo} /><div className="ex-catalog-content">
    <a className="ex-back" href={sitePath('/experience')}>← Все направления</a><h1>{data.title}</h1>
    <section aria-labelledby="catalog-question"><h2 id="catalog-question">{data.question}</h2>
      <div className="ex-options">{data.options.map(([label, href]) => <a href={href} key={label}>{label}<span>↗</span></a>)}</div>
    </section>
    {product && <article className="ex-catalog-product"><img src={product.image} alt={product.description} /><div><h2>{product.name}</h2><p>{product.description}</p><p>{product.fact} · {product.value}</p><a href={product.source}>Характеристики изделия ↗</a></div></article>}
    <a className="ex-all" href={data.all}>Весь ассортимент направления ↗</a>
  </div></main>;
}

export default function Experience({ Logo }) {
  const section = appPath(location.pathname).split('/')[3];
  const forceIntro = new URLSearchParams(location.search).get('intro') === '1';
  const [entryReason] = useState(() => forceIntro ? 'requested' : reducedMotion() ? 'reduced-motion' : hasVisited() ? 'seen' : 'first-visit');
  const [phase, setPhase] = useState(() => forceIntro || (!hasVisited() && !reducedMotion()) ? 'loading' : 'ready');
  const [active, setActive] = useState('auto');
  const [preview, setPreview] = useState(null);
  const [cycle, setCycle] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [nodeOpen, setNodeOpen] = useState(false);
  const intro = phase === 'loading' || phase === 'playing';
  const productId = preview || active;
  const product = products[productId];
  useEffect(() => {
    document.title = section ? `${sections[section]?.title || 'Каталог'} — БЕЦЕМА` : 'БЕЦЕМА — Техника и оборудование';
    if(section) return;
    let cancelled = false;
    Promise.all(Object.values(products).map(p => new Promise(resolve => {
      const image = new Image();
      image.onload = () => { prepareDrawing(image); resolve(); };
      image.onerror = resolve;
      image.src = p.image;
    }))).then(() => {
      if(!cancelled) {
        setPhase(p => p === 'loading' ? 'playing' : p);
      }
    });
    return () => { cancelled = true; };
  }, [section]);
  useEffect(() => {
    if(phase !== 'unveil') return;
    const timer = setTimeout(() => setPhase('ready'), 1900);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if(!revealing) return;
    const timer = setTimeout(() => setRevealing(false), 1900);
    return () => clearTimeout(timer);
  }, [revealing, cycle]);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if(preference.matches) { rememberVisit(); setPhase('ready'); setRevealing(false); } };
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  if (section) return <CatalogSection section={section} Logo={Logo} />;
  function select(id) {
    setActive(id); setPreview(null); setNodeOpen(false); setCycle(c => c + 1); setRevealing(!reducedMotion());
  }
  function replayIntro() {
    setActive('auto');
    setPreview(null);
    setNodeOpen(false);
    setRevealing(false);
    setCycle(c => c + 1);
    setPhase('playing');
  }
  function peek(id) { if(matchMedia('(hover: hover)').matches) { setPreview(id); setNodeOpen(false); } }
  if(intro) return <LightIntro key={cycle} onFinish={() => { rememberVisit(); setPhase('unveil'); }} onSkip={() => { rememberVisit(); setPhase('ready'); }} />;
  const mode = phase === 'unveil' ? 'reveal' : preview ? preview === active ? 'hint' : 'ghost' : revealing ? 'reveal' : 'ready';
  return <main className={`ex-page phase-${phase} `} data-entry-reason={entryReason} onKeyDown={e => { if(e.key === 'Escape') { setNodeOpen(false); setPreview(null); } }}>
    <Header Logo={Logo} />
    <div className="ex-panel" aria-hidden="true" /><div className="ex-floor" aria-hidden="true" />
    <div className="ex-heading"><h1>Техника<br />и оборудование</h1>
      <div className="ex-directions" aria-label="Направления завода">
        {directions.map(direction => direction.href ? <a href={sitePath(direction.href)} key={direction.id}>{direction.label}<span>↗</span></a> :
          <button key={direction.id} aria-label={direction.label} aria-pressed={active === direction.id} onPointerEnter={() => peek(direction.id)} onPointerLeave={() => setPreview(null)}
            onFocus={() => { setPreview(direction.id); setNodeOpen(false); }} onBlur={() => setPreview(null)} onClick={() => select(direction.id)}>
            {direction.label}<span>{active === direction.id ? '−' : '+'}</span></button>)}
      </div>
    </div>
    <div className={`ex-stage ex-stage-${productId}`}>
      <div className="ex-contact" aria-hidden="true" />
      <ExperienceProduct key={productId} product={product} mode={mode} cycle={`${phase}-${cycle}`}
        onNode={!intro && !preview && !revealing ? setNodeOpen : null} nodeOpen={nodeOpen} />
    </div>
    <div className="ex-caption" aria-live="polite"><div><h2>{products[active].name}</h2><p>{products[active].description}</p></div>
      <a href={sitePath(`/experience/catalog/${active}`)} className="ex-category-link">{products[active].link} <span>→</span></a>
    </div>
    <footer className="ex-bottom"><span>Машиностроительный завод · Красногорск</span><button className="ex-replay" onClick={replayIntro}>Повторить вступление ↺</button><a href="https://www.becema.ru/kontakty">Обсудить задачу ↗</a></footer>
  </main>;
}
