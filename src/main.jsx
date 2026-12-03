import {sitePath,appPath} from './sitePaths';
import React, { useEffect, useRef, useState } from "react";
import TankerCategory from "./TankerCategory";
import { createRoot } from "react-dom/client";
import "./style.css";
import Drawing from "./Drawing";

const ANIMATION_DURATION = 6200;

const views = {
  angle: {
    label: "Ракурс ¾",
    name: "Из чертежа в объём",
    image: sitePath("/images/angle-v3.png"),
    drawingImage: sitePath("/images/angle-v2.png"),
  },
  profile: {
    label: "В профиль",
    name: "Из чертежа в каталог",
    image: sitePath("/images/profile-v2.png"),
  },
};
const clamp = (n) => Math.min(1, Math.max(0, n));
const smooth = (n) => {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
};
function Logo({ href = "/" }) {
  return (
    <a className="logo" href={sitePath(href)} aria-label="Бецема — на главную">
      <img className="brand-mark" src={sitePath('/images/becema-logo.svg')} alt="" />
      <strong>БЕЦЕМА</strong>
      <small>
        МАШИНОСТРОИТЕЛЬНЫЙ
        <br />
        ЗАВОД
      </small>
    </a>
  );
}
function Icon({ name }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      {name === "play" ? (
        <path d="m9 5 10 7-10 7Z" />
      ) : name === "pause" ? (
        <path d="M8 5v14M16 5v14" />
      ) : name === "replay" ? (
        <>
          <path d="M4 10a8 8 0 1 1 1 8M4 4v6h6" />
        </>
      ) : name === "close" ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : (
        <>
          <path d="M5 8V5h3M16 5h3v3M19 16v3h-3M8 19H5v-3" />
          <path d="M8 12h8M12 8v8" />
        </>
      )}
    </svg>
  );
}

const categories = [
  {
    title: "Автоспецтехника",
    desc: "Полуприцепы-цистерны и специальный транспорт",
    image: "special.jpg",
  },
  {
    title: "Дорожная техника",
    desc: "Самосвалы и дорожно-строительные машины",
    image: "road.jpg",
  },
  {
    title: "Оборудование",
    desc: "Технологические решения для промышленности",
    image: "equipment.jpg",
  },
];
function App() {
  const [view, setView] = useState(() =>
    new URLSearchParams(location.search).get("view") === "profile"
      ? "profile"
      : "angle",
  );
  const [progress, setProgress] = useState(0),
    [playing, setPlaying] = useState(true),
    [ready, setReady] = useState(false),
    [modal, setModal] = useState(null),
    [sent, setSent] = useState(false),
    [menu, setMenu] = useState(false);
  const time = useRef(0),
    frame = useRef(0),
    last = useRef(null),
    dialog = useRef(null),
    opener = useRef(null);
  const config = views[view];
  const onReady = React.useCallback(() => setReady(true), []);
  useEffect(() => {
    if (!playing || !ready) return;
    last.current = null;
    const tick = (now) => {
      if (last.current !== null)
        time.current += Math.min(now - last.current, 60);
      last.current = now;
      const p = Math.min(time.current / ANIMATION_DURATION, 1);
      setProgress(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, ready]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      time.current = ANIMATION_DURATION;
      setProgress(1);
      setPlaying(false);
    }
  }, []);
  useEffect(() => {
    const onPop = () =>
      changeView(
        new URLSearchParams(location.search).get("view") === "profile"
          ? "profile"
          : "angle",
        false,
      );
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [view]);
  useEffect(() => {
    if (modal) {
      dialog.current.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.current?.close();
      document.body.style.overflow = "";
      opener.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [modal]);
  function changeView(next, push = true) {
    if (next === view) return;
    setView(next);
    setReady(false);
    time.current = 0;
    setProgress(0);
    setPlaying(true);
    if (push) {
      const url = new URL(location.href);
      url.searchParams.set("view", next);
      history.pushState({}, "", url);
    }
  }
  function replay() {
    time.current = 0;
    setProgress(0);
    setPlaying(true);
  }
  function openModal(title) {
    opener.current = document.activeElement;
    setSent(false);
    setModal(title);
  }
  const move = smooth((progress - 0.52) / 0.37),
    reveal = clamp((progress - 0.26) / 0.31),
    draw = clamp(progress / 0.22),
    copy = smooth((progress - 0.66) / 0.22);
  const scale = view === "angle" ? 0.69 + 0.31 * move : 0.9 + 0.1 * move;
  const x = view === "angle" ? 11 * (1 - move) : -17 * (1 - move);
  const y = -11 * (1 - move);
  return (
    <>
      <header className="header">
        <Logo />
        <nav className={menu ? "nav open" : "nav"}>
          {[
            ["Продукция", "catalog"],
            ["Производство", "production"],
            ["Сервис", "service"],
            ["Компания", "company"],
          ].map(([label, id]) => (
            <a key={id} href={"#" + id} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
          <a href="#contacts" onClick={() => setMenu(false)}>
            Контакты
          </a>
        </nav>
        <button
          className="button blue header-cta"
          onClick={() => openModal("Запросить коммерческое предложение")}
        >
          Запросить КП
        </button>
        <button
          className="menu-button"
          aria-label="Открыть меню"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          ☰
        </button>
      </header>
      <main>
        <section
          className={
            "hero " + view + (progress > 0.95 ? " engine-running" : "")
          }
          aria-label="Интерактивная презентация техники"
        >
          <div className="hero-top">
            <span>ОТ ЧЕРТЕЖА К ГОТОВОЙ МАШИНЕ</span>
            <div className="view-switch" aria-label="Вариант анимации">
              {Object.entries(views).map(([key, value]) => (
                <button
                  aria-pressed={view === key}
                  key={key}
                  className={view === key ? "active" : ""}
                  onClick={() => changeView(key)}
                >
                  {value.label}
                </button>
              ))}
            </div>
          </div>
          <div className="blueprint" style={{ opacity: 1 - move * 0.82 }}>
            <div className="dimension top-dimension">
              <span>БЦМ-110.1</span>
              <span>ОБЩИЙ ВИД</span>
            </div>
            <div className="cross cross-a" />
            <div className="cross cross-b" />
            <div className="cross cross-c" />
            <div className="cross cross-d" />
            <span className="drawing-caption">БЕЦЕМА / ИНЖЕНЕРНОЕ РЕШЕНИЕ</span>
          </div>
          <div
            className="hero-copy"
            style={{
              opacity: copy,
              transform: `translateY(${(1 - copy) * 20}px)`,
            }}
          >
            <span className="eyebrow">СОЗДАЁМ ТЕХНИКУ. РЕШАЕМ ЗАДАЧИ.</span>
            <h1>
              Инженерия.
              <br />
              Воплощённая
              <br />в металле.
            </h1>
            <div className="gold-rule" />
            <p>
              Спецтехника и оборудование
              <br />
              для ваших задач
            </p>
            <div className="hero-actions">
              <a className="button blue" href="#catalog">
                Каталог техники
              </a>
              <button
                className="button glass"
                onClick={() => openModal("Подобрать технику")}
              >
                Запросить КП
              </button>
            </div>
          </div>
          <div className="floor" />
          <div
            className="arrival-glow"
            style={{ opacity: smooth((progress - 0.6) / 0.25) * 0.4 }}
          />
          <div
            className="vehicle-shadow"
            style={{ opacity: reveal * 0.7, transform: `scale(${scale})` }}
          />
          <div
            className="vehicle"
            style={{
              "--move-x": `${x}%`,
              "--move-y": `${y}%`,
              "--vehicle-scale": scale,
            }}
          >
            <div className="vehicle-body">
              <div
                className="sketch-layer"
                style={{
                  opacity: 1 - move * 0.94,
                }}
              >
                <Drawing
                  key={view}
                  src={config.drawingImage || config.image}
                  view={view}
                  progress={draw}
                  onReady={onReady}
                />
              </div>
              <img
                className="vehicle-photo"
                src={config.image}
                alt="Серебристый полуприцеп-цистерна Бецема с графитовым тягачом"
                style={{
                  clipPath: `inset(0 ${100 - reveal * 100}% 0 0)`,
                  opacity: ready ? 1 : 0,
                }}
              />
              <div
                className="metal-shine"
                style={{
                  WebkitMaskImage: `url(${config.image})`,
                  maskImage: `url(${config.image})`,
                  opacity: reveal,
                }}
              >
                <div
                  style={{
                    transform: `translateX(${-120 + smooth((progress - 0.5) / 0.45) * 260}%)`,
                  }}
                />
              </div>
              <div className="headlight headlight-left" />
              <div className="headlight headlight-right" />
            </div>
            <div
              className="scan-line"
              style={{
                left: `${reveal * 100}%`,
                opacity: progress > 0.26 && progress < 0.57 ? 1 : 0,
              }}
            />
          </div>
          <div className="animation-status" aria-live="off">
            <span className="status-cross">+</span>
            {!ready
              ? "Подготовка чертежа"
              : progress < 0.27
                ? "Точность в каждой линии"
                : progress < 0.58
                  ? "Идея обретает форму"
                  : progress < 0.89
                    ? "Инженерия становится реальностью"
                    : "Создано для ваших задач"}
          </div>
          <div
            className="product-rail"
            style={{
              opacity: copy,
              transform: `translateY(${(1 - copy) * 15}px)`,
            }}
          >
            <div className="product-title">
              <small>АВТОСПЕЦТЕХНИКА</small>
              <strong>БЦМ-110.1</strong>
            </div>
            <span className="product-type">
              Полуприцеп-цистерна
              <br />
              <small>Для светлых нефтепродуктов</small>
            </span>
            <div className="product-views">
              {Object.entries(views).map(([key, v]) => (
                <button
                  key={key}
                  className={view === key ? "selected" : ""}
                  aria-label={"Показать " + v.label}
                  aria-pressed={view === key}
                  onClick={() => changeView(key)}
                >
                  <img src={v.image} alt="" />
                </button>
              ))}
            </div>
            <button
              className="detail-button"
              onClick={() => openModal("Полуприцеп-цистерна БЦМ-110.1")}
            >
              <Icon name="detail" />
              <span>О модели</span>
            </button>
          </div>
        </section>
        <div className="playback">
          <div className="playback-label">
            <span className="little-square" />
            {config.name}
          </div>
          <button
            aria-label={
              playing ? "Приостановить анимацию" : "Продолжить анимацию"
            }
            onClick={() => {
              if (progress === 1) replay();
              else setPlaying(!playing);
            }}
          >
            <Icon name={playing ? "pause" : "play"} />
          </button>
          <input
            aria-label="Прогресс анимации"
            type="range"
            min="0"
            max="1000"
            value={Math.round(progress * 1000)}
            onChange={(e) => {
              setPlaying(false);
              time.current =
                (Number(e.target.value) / 1000) * ANIMATION_DURATION;
              setProgress(Number(e.target.value) / 1000);
            }}
          />
          <button className="replay" onClick={replay}>
            <Icon name="replay" />
            <span>Повторить</span>
          </button>
        </div>
        <section className="catalog section" id="catalog">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ПРОДУКЦИЯ ЗАВОДА</span>
              <h2>Техника для ваших задач</h2>
            </div>
            <a
              className="text-link"
              href="https://www.becema.ru/Catalog"
              target="_blank"
              rel="noreferrer"
            >
              Весь каталог <span>↗</span>
            </a>
          </div>
          <div className="category-grid">
            {categories.map((c) => (
              <button
                className="category"
                key={c.title}
                onClick={() => c.title === "Автоспецтехника" ? location.assign(sitePath("/polupritsepy-cisterny")) : openModal(c.title)}
              >
                <div className="category-image">
                  <img
                    src={sitePath("/images/" + c.image)}
                    alt={c.title}
                    loading="lazy"
                  />
                </div>
                <div className="category-copy">
                  <h3>{c.title}</h3>
                  <span>↗</span>
                  <p>{c.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
        <section className="production section" id="production">
          <div className="production-image">
            <img
              src={sitePath('/images/factory.jpg')}
              alt="Производство техники на заводе Бецема"
              loading="lazy"
            />
            <span className="image-caption">БЕЦЕМА · ПРОИЗВОДСТВО</span>
          </div>
          <div className="production-copy" id="company">
            <span className="eyebrow">ОТ ИДЕИ ДО ВОПЛОЩЕНИЯ</span>
            <h2>
              От чертежа —<br />к готовой машине
            </h2>
            <div className="gold-rule" />
            <p>
              За каждой машиной — инженерная мысль, работа с металлом и внимание
              к деталям.
            </p>
            <p>
              Разрабатываем и производим спецтехнику и технологическое
              оборудование. Подбираем решения под задачи вашего предприятия.
            </p>
            <a
              className="button blue"
              href="https://www.becema.ru/o-kompanii"
              target="_blank"
              rel="noreferrer"
            >
              О производстве
            </a>
            <div className="production-notes">
              <span>Проектирование</span>
              <span>Изготовление</span>
              <span>Сервис</span>
            </div>
          </div>
        </section>
        <section className="service section" id="service">
          <span className="eyebrow">РЯДОМ НА КАЖДОМ ЭТАПЕ</span>
          <h2>
            Техника работает.
            <br />
            Мы остаёмся на связи.
          </h2>
          <p>Подбор оборудования, сервисное обслуживание и запасные части.</p>
          <button
            className="button glass"
            onClick={() => openModal("Обратиться в сервис")}
          >
            Связаться с сервисом
          </button>
        </section>
        <section className="contact-strip section" id="contacts">
          <h2>Обсудим вашу задачу</h2>
          <p>
            Расскажите, какая техника вам нужна.
            <br />
            Подготовим коммерческое предложение.
          </p>
          <button
            className="button blue"
            onClick={() => openModal("Обсудить вашу задачу")}
          >
            Запросить КП
          </button>
        </section>
      </main>
      <footer className="footer">
        <Logo />
        <span>Красногорск, Ильинское шоссе, 15А</span>
        <a href="tel:+74950198484">+7 (495) 019-84-84</a>
        <a href="mailto:market@becema.ru">market@becema.ru</a>
        <small>Концепция сайта · 2026</small>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => setModal(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setModal(null);
        }}
      >
        <button
          className="modal-close"
          aria-label="Закрыть"
          onClick={() => setModal(null)}
        >
          <Icon name="close" />
        </button>
        <span className="eyebrow">БЕЦЕМА</span>
        <h2>{modal}</h2>
        {sent ? (
          <div className="success">
            <span>✓</span>
            <h3>Спасибо за интерес</h3>
            <p>
              Это демонстрация формы. Для связи с заводом напишите на{" "}
              <a href="mailto:market@becema.ru">market@becema.ru</a>.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
          >
            <p>Оставьте контакты и расскажите о вашей задаче.</p>
            <label>
              Ваше имя
              <input
                name="name"
                autoComplete="name"
                required
                placeholder="Как к вам обращаться"
              />
            </label>
            <label>
              Телефон или e-mail
              <input
                name="contact"
                required
                placeholder="Контакт для обратной связи"
              />
            </label>
            <label>
              Ваша задача
              <textarea
                name="message"
                rows="3"
                placeholder="Какая техника вас интересует?"
              />
            </label>
            <p className="demo-note">
              Демонстрационная форма макета. Данные не отправляются.
            </p>
            <button className="button blue" type="submit">
              Отправить запрос
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
const Experience = React.lazy(() => import("./Experience"));
const ExperienceArchive = React.lazy(() => import("./ExperienceArchive"));
const CatalogApp = React.lazy(() => import("./CatalogApp"));
const TrailerPreview = React.lazy(() => import("./TrailerPreview"));
const path=appPath(location.pathname).replace(/\/$/, "") || "/";
createRoot(document.getElementById("root")).render(<React.Suspense fallback={<div style={{minHeight:'100vh',background:'#0c1118'}}/>}>{path==='/archive/first' ? <App/> : path==='/archive/experience' ? <ExperienceArchive Logo={Logo}/> : path==='/archive/polupritsepy-cisterny' ? <TankerCategory Logo={Logo}/> : path==='/preview/bcm-110-1' ? <TrailerPreview/> : <CatalogApp/>}</React.Suspense>);
