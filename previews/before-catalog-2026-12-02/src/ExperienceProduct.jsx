import React, { useEffect, useState } from 'react';

const drawings = new Map();

// Both line work and lighting masks use the pixels of the single master image.
export function prepareDrawing(image) {
  if (drawings.has(image.src)) return drawings.get(image.src);
  const width = 1400;
  const height = Math.round(width * image.naturalHeight / image.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const luminance = new Float32Array(width * height);
  const top = [], bottom = [];
  for (let x = 0; x < width; x += 2) {
    let first = -1, last = -1;
    for (let y = 0; y < height; y++) {
      if (pixels[(y * width + x) * 4 + 3] > 180) {
        if (first === -1) first = y;
        last = y;
      }
    }
    if (first !== -1) { top.push([x, first]); bottom.push([x, last]); }
  }
  for (let i = 0; i < luminance.length; i++) {
    luminance[i] = .2126 * pixels[i * 4] + .7152 * pixels[i * 4 + 1] + .0722 * pixels[i * 4 + 2];
  }
  const edge = context.createImageData(width, height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (pixels[i * 4 + 3] < 100) continue;
      const outer = pixels[(i - 1) * 4 + 3] < 100 || pixels[(i + 1) * 4 + 3] < 100 || pixels[(i - width) * 4 + 3] < 100 || pixels[(i + width) * 4 + 3] < 100;
      const gradient = Math.hypot(luminance[i + 1] - luminance[i - 1], luminance[i + width] - luminance[i - width]);
      const opacity = outer ? 230 : gradient > 37 ? Math.min(150, gradient) : 0;
      edge.data.set([162, 197, 221, opacity], i * 4);
    }
  }
  context.putImageData(edge, 0, 0);
  const outline = [...top, ...bottom.reverse()].map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ') + ' Z';
  const drawing = { edge: canvas.toDataURL(), outline, width, height };
  drawings.set(image.src, drawing);
  return drawing;
}

export default function ExperienceProduct({ product, mode = 'ready', cycle = 0, onNode, nodeOpen = false }) {
  const [drawing, setDrawing] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.onload = () => { if (!cancelled) setDrawing(prepareDrawing(image)); };
    image.src = product.image;
    return () => { cancelled = true; };
  }, [product]);
  return <div className={`ex-object ${mode}`} style={{ '--node-x': product.node[0] + '%', '--node-y': product.node[1] + '%', '--object-mask': `url("${product.image}")` }} key={cycle}>
    <img className="ex-metal" src={product.image} alt={`${product.name} — ${product.description}`} />
    {drawing && <>
      <img className="ex-edges" src={drawing.edge} alt="" />
      <svg className="ex-outline" viewBox={`0 0 ${drawing.width} ${drawing.height}`} aria-hidden="true"><path d={drawing.outline} pathLength="1" /></svg>
      {nodeOpen && <img className="ex-node-lines" src={drawing.edge} alt="" />}
    </>}
    <div className="ex-sweep" aria-hidden="true" />
    {onNode && <div className="ex-node-group" onPointerEnter={event => { if(event.pointerType !== 'touch') onNode(true); }} onPointerLeave={event => { if(event.pointerType !== 'touch') onNode(false); }}>
      <button className="ex-node" aria-label={`Характеристика ${product.name}`} aria-expanded={nodeOpen}
        onFocus={() => onNode(true)} onBlur={event => { if(!event.currentTarget.parentElement.contains(event.relatedTarget)) onNode(false); }}
        onClick={() => onNode(true)}>+</button>
      {nodeOpen && <div className="ex-fact" role="status"><small>{product.name}</small><span>{product.fact}</span><strong>{product.value}</strong><a href={product.source}>Заводская карточка ↗</a></div>}
    </div>}
  </div>;
}
