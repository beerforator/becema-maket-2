import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {prepareDrawing} from './ExperienceProduct';
import {urlFor} from './siteData';
import {sitePath} from './sitePaths';

const mediaCache=new Map(), pending=new Map();
export function warmProduct(product){
 if(mediaCache.has(product.image))return Promise.resolve(mediaCache.get(product.image));
 if(pending.has(product.image))return pending.get(product.image);
 const loadImage=source=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=source;});
 const promise=Promise.all([loadImage(product.image),product.drawing?fetch(product.drawing).then(response=>{if(!response.ok)throw new Error('Drawing unavailable');return response.json();}):null]).then(async([image,cachedDrawing])=>{
   const drawing=cachedDrawing?{...cachedDrawing,edge:sitePath(cachedDrawing.edge)}:prepareDrawing(image);
   if(cachedDrawing)await loadImage(drawing.edge);
   const media={source:product.image,ratio:image.naturalWidth/image.naturalHeight,drawing};
   mediaCache.set(product.image,media);return media;
 }).catch(error=>{pending.delete(product.image);throw error;});
 pending.set(product.image,promise);return promise;
}
export default function ProductExplorer({product,reveal=0,compact=false,previewOnly=false,paused=false,onFocusChange}) {
  const viewport=useRef(null),lastNode=useRef(null);
  const blueprint=useRef(null);
  const [size,setSize]=useState({w:800,h:600});
  const [media,setMedia]=useState(()=>mediaCache.get(product.image));
  const current=mediaCache.get(product.image)||(media?.source===product.image?media:null);
  const ratio=current?.ratio||product.ratio||2, drawing=current?.drawing;
  const [selected,setSelected]=useState(null),[hover,setHover]=useState(null);

  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize({w:entry.contentRect.width,h:entry.contentRect.height}));
    if(viewport.current)observer.observe(viewport.current);
    return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    let cancelled=false;
    setSelected(null);setHover(null);
    warmProduct(product).then(value=>{if(!cancelled)setMedia(value);}).catch(()=>{});
    return()=>{cancelled=true;};
  },[product.image]);
  useEffect(()=>{onFocusChange?.(!!selected);},[selected,onFocusChange]);
  useLayoutEffect(()=>{
    setSelected(null);setHover(null);
    if(viewport.current){delete viewport.current.dataset.tracking;viewport.current.style.setProperty('--parallax-x','0px');viewport.current.style.setProperty('--parallax-y','0px');}
  },[reveal,paused]);
  useLayoutEffect(()=>{
    const plate=blueprint.current;if(!plate)return;
    plate.getAnimations().forEach(animation=>animation.cancel());
    plate.style.opacity='1';
    if(previewOnly||paused)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){plate.style.opacity='0';return;}
    const fade=plate.animate([{opacity:1,offset:0},{opacity:1,offset:.65},{opacity:0}],{duration:1400,fill:'forwards'});
    return()=>fade.cancel();
  },[drawing,previewOnly,reveal,paused]);


  const node=product.nodes.find(n=>n.id===(selected||hover))||product.nodes[0];
  const narrow=typeof window!=='undefined'&&matchMedia('(max-width:760px)').matches;
  const scale=selected?Math.min(node.scale||2,!narrow&&size.w<640?1.35:3):1;
  const w=Math.min(size.w,size.h*ratio),h=w/ratio;
  const target=selected&&!narrow?34:50;
  const tx=selected?(50-node.x)*scale+target-50:0,ty=selected?(50-node.y)*scale:0;
  function inspect(id,event){event.stopPropagation();lastNode.current=id;setHover(null);setSelected(id);}
  function reset(){
    if(!selected)return;
    setSelected(null);setHover(null);
    if(viewport.current){delete viewport.current.dataset.tracking;viewport.current.style.setProperty('--parallax-x','0px');viewport.current.style.setProperty('--parallax-y','0px');}
    requestAnimationFrame(()=>viewport.current?.querySelector(`[data-node="${lastNode.current}"]`)?.focus({preventScroll:true}));
  }

  return <div className={`pe ${compact?'pe-compact':''} ${selected?'pe-focused':''} ${product.opaque?'pe-opaque':''} ${narrow?'pe-narrow':''} ${previewOnly?'pe-preview-only':''} ${drawing?'pe-ready':''} ${paused?'pe-paused':''}`}
    onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();reset();}}}>
    <div className="pe-viewport" ref={viewport} onPointerMove={e=>{
        if(!selected||e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
        e.currentTarget.dataset.tracking='true';
        e.currentTarget.style.setProperty('--cursor-x',x+'px');e.currentTarget.style.setProperty('--cursor-y',y+'px');
        e.currentTarget.style.setProperty('--parallax-x',((x/r.width-.5)*-48)+'px');e.currentTarget.style.setProperty('--parallax-y',((y/r.height-.5)*-32)+'px');
      }} onPointerLeave={e=>{delete e.currentTarget.dataset.tracking;e.currentTarget.style.setProperty('--parallax-x','0px');e.currentTarget.style.setProperty('--parallax-y','0px');}}>
      {selected&&<span className="pe-cursor" aria-hidden="true"><i/><b/></span>}
      {selected&&<button className="pe-return-surface" aria-label={`Общий вид ${product.name}`} onClick={reset}/>}
      <div className="pe-centre" style={{width:w,height:h}}>
        <div className="pe-parallax"><div className="pe-camera" style={{transform:`translate(${tx}%, ${ty}%) scale(${scale})`}}>
          {drawing&&<div className="pe-blueprint" ref={blueprint} aria-hidden="true">
            <div className="pe-initial-lines" style={{backgroundImage:`url("${drawing.edge}")`}}/>
            <svg className="pe-outline" viewBox={`0 0 ${drawing.width} ${drawing.height}`}><path d={drawing.outline} pathLength="1"/></svg>
          </div>}
          <div className="pe-reveal" key={drawing?reveal:'loading'}>
            <div className="pe-photo" role="img" aria-label={`${product.name} — ${product.description}`} style={{backgroundImage:`url("${product.image}")`,maskImage:`url("${product.image}")`}}/>
            {drawing&&<>
              <div className="pe-reveal-light" aria-hidden="true" style={{backgroundImage:`url("${product.image}")`}}/>
              {(selected||hover)&&<div className="pe-node-outline" aria-hidden="true" style={{backgroundImage:`url("${drawing.edge}")`,maskImage:`radial-gradient(ellipse ${node.rx||24}% ${node.ry||26}% at ${node.x}% ${node.y}%,#000 45%,transparent 100%)`}}/>}
            </>}
          </div>
          {!selected&&!previewOnly&&product.nodes.map(n=><button key={n.id} data-node={n.id} className="pe-hotspot" style={{left:n.x+'%',top:n.y+'%'}}
            onClick={e=>inspect(n.id,e)} onPointerEnter={e=>{if(e.pointerType!=='touch')setHover(n.id);}} onPointerLeave={()=>setHover(null)}
            onFocus={()=>setHover(n.id)} onBlur={()=>setHover(null)} aria-label={`Осмотреть узел: ${n.title}`}>
            <span className="pe-plus">+</span><span className="pe-label">{n.title}</span>
          </button>)}
        </div></div>
      </div>
    </div>
    {selected&&<aside className="pe-inspector" aria-live="polite"><h3>{node.title}</h3><strong>{node.value}</strong>
      <span className="pe-fact-label">{node.fact}</span><p>{node.text}</p>
      {product.page&&<a href={urlFor(product.page)+'#characteristics'}>Все характеристики</a>}
    </aside>}
  </div>;
}
