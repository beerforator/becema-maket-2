import React, { useEffect, useRef, useState } from 'react';
import './lightIntro.css';

const sequence = [
  { id: 'truck', image: '/experience/intro/truck-rim.png' },
  { id: 'tanker', image: '/experience/intro/tanker-rim.png' },
  { id: 'loader', image: '/experience/intro/loader-rim.png' },
];
const shotDuration = 2600;
const speedKey = 'becema-intro-speed';
const defaultSpeed = 2;
const clamp = value => Math.max(0, Math.min(1, value));
const speedFormat = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 });

function savedSpeed() {
  try {
    const value = Number(sessionStorage.getItem(speedKey));
    return value >= .5 && value <= 3 ? value : defaultSpeed;
  } catch {
    return defaultSpeed;
  }
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

export default function LightIntro({ onFinish, onSkip }) {
  const host = useRef(null);
  const finished = useRef(onFinish);
  finished.current = onFinish;
  const [speed, setSpeed] = useState(savedSpeed);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    try { sessionStorage.setItem(speedKey, String(speed)); } catch { /* Playback also works without storage. */ }
  }, [speed]);

  useEffect(() => {
    const canvas = host.current;
    // Freeze a precise frame for local visual review of the moving light.
    const query = new URLSearchParams(location.search);
    const reviewTime = import.meta.env.DEV && query.has('introAt') ? Number(query.get('introAt')) : NaN;
    const context = canvas.getContext('2d');
    let cancelled = false, frame;
    let width = 1, height = 1;
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    Promise.all(sequence.map(async shot => ({ ...shot, rim: await loadImage(shot.image) }))).then(shots => {
      if (cancelled) return;
      const lit = document.createElement('canvas');
      const light = lit.getContext('2d');
      let previousTime, playbackTime = 0;

      function render(now) {
        if (cancelled) return;
        previousTime ??= now;
        // Integrating speed keeps the current shot continuous when the control changes.
        playbackTime += Math.min(now - previousTime, 100) * speedRef.current;
        previousTime = now;
        const elapsed = Number.isFinite(reviewTime) ? reviewTime : playbackTime;
        const index = Math.floor(elapsed / shotDuration);
        if (index >= shots.length) { finished.current(); return; }
        const shot = shots[index];
        const t = (elapsed % shotDuration) / shotDuration;
        canvas.dataset.shot = shot.id;
        canvas.dataset.light = t < .08 || t > .88 ? 'dark' : t > .40 && t < .60 ? 'peak' : 'passing';

        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = 1;
        context.fillStyle = '#020304';
        context.fillRect(0, 0, width, height);
        const scale = Math.min(width * .84 / shot.rim.width, height * .50 / shot.rim.height);
        const w = shot.rim.width * scale, h = shot.rim.height * scale;
        const x = (width - w) / 2;
        const floor = height * (width < 760 ? .65 : .74);
        const y = floor - h;

        // The floor is fixed across every shot, including the completely dark gaps.
        const floorLight = context.createRadialGradient(width / 2, floor, 0, width / 2, floor, width * .43);
        floorLight.addColorStop(0, '#10151a');
        floorLight.addColorStop(1, '#020304');
        context.fillStyle = floorLight;
        context.globalAlpha = .38;
        context.fillRect(0, floor, width, height - floor);
        context.globalAlpha = 1;

        // Finite light support leaves the object fully hidden before and after the beam.
        // Its soft shoulders reveal the silhouette, with a brighter core between them.
        if (t >= .08 && t <= .88) {
          if (lit.width !== Math.ceil(w) || lit.height !== Math.ceil(h)) {
            lit.width = Math.ceil(w);
            lit.height = Math.ceil(h);
          }
          light.globalCompositeOperation = 'source-over';
          light.clearRect(0, 0, lit.width, lit.height);
          light.filter = 'brightness(1.4)';
          light.drawImage(shot.rim, 0, 0, w, h);
          light.filter = 'none';
          // A broad, soft falloff leads into a distinct band of grazing light.
          const radius = w * .82;
          const progress = clamp((t - .08) / .80);
          const beam = -radius + progress * (w + radius * 2);
          const horizontal = light.createLinearGradient(beam - radius, 0, beam + radius, 0);
          horizontal.addColorStop(0, 'rgba(255,255,255,0)');
          horizontal.addColorStop(.20, 'rgba(255,255,255,.075)');
          horizontal.addColorStop(.37, 'rgba(255,255,255,.28)');
          horizontal.addColorStop(.47, 'rgba(255,255,255,.75)');
          horizontal.addColorStop(.50, 'rgba(255,255,255,1)');
          horizontal.addColorStop(.53, 'rgba(255,255,255,.75)');
          horizontal.addColorStop(.63, 'rgba(255,255,255,.28)');
          horizontal.addColorStop(.80, 'rgba(255,255,255,.075)');
          horizontal.addColorStop(1, 'rgba(255,255,255,0)');
          light.globalCompositeOperation = 'destination-in';
          light.fillStyle = horizontal;
          light.fillRect(0, 0, lit.width, lit.height);

          // Top lighting fades down the product instead of forming a uniform side strip.
          const overhead = light.createLinearGradient(0, 0, 0, h);
          overhead.addColorStop(0, 'rgba(255,255,255,1)');
          overhead.addColorStop(.25, 'rgba(255,255,255,.90)');
          overhead.addColorStop(.55, 'rgba(255,255,255,.50)');
          overhead.addColorStop(.85, 'rgba(255,255,255,.12)');
          overhead.addColorStop(1, 'rgba(255,255,255,0)');
          light.fillStyle = overhead;
          light.fillRect(0, 0, lit.width, lit.height);

          context.globalCompositeOperation = 'screen';
          // Bloom comes from the illuminated pixels, so it follows the metal reflections.
          context.filter = 'blur(4px)';
          context.globalAlpha = .35;
          context.drawImage(lit, x, y);
          context.filter = 'none';
          context.globalAlpha = 1;
          context.drawImage(lit, x, y);
          context.globalCompositeOperation = 'source-over';
          context.globalAlpha = .06;
          context.save();
          context.translate(0, floor + 3);
          context.scale(1, -.18);
          context.drawImage(lit, x, -h);
          context.restore();
          context.globalAlpha = 1;
        }
        frame = requestAnimationFrame(render);
      }
      frame = requestAnimationFrame(render);
    }).catch(() => { if (!cancelled) finished.current(); });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <section className="light-intro" aria-label="Световое вступление">
    <canvas ref={host} aria-label="Профильные силуэты самосвала, цистерны и погрузчика в контровом свете" />
    <div className="light-intro-controls">
      <label className="light-intro-speed">Скорость
        <input type="range" min="0.5" max="3" step="0.25" value={speed}
          aria-label="Скорость вступления" aria-valuetext={`${speedFormat.format(speed)}×`}
          onChange={event => setSpeed(Number(event.target.value))} />
        <output>{speedFormat.format(speed)}×</output>
      </label>
      <button onClick={onSkip}>Пропустить →</button>
    </div>
  </section>;
}
