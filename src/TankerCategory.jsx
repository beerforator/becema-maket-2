import {sitePath,appPath} from './sitePaths';
import React,{lazy,Suspense,useState} from 'react';
import './tanker.css';

const Scene=lazy(()=>import('./TrailerScene'));
const factory='https://www.becema.ru/avtospetstekhnika/benzovozy/polupritsepy-cisterny/Product_25?lang=en-GB';

export default function TankerCategory({Logo}){
  const [detail,setDetail]=useState(false);
  return <main className="tank-page">
    <header><Logo/><a href={sitePath('/#catalog')}>Каталог техники ↗</a></header>
    <div className="tank-wrap">
      <nav aria-label="Хлебные крошки"><a href={sitePath('/')}>Главная</a> / <a href={sitePath('/#catalog')}>Автоспецтехника</a> / Полуприцепы-цистерны</nav>
      <div className="tank-title"><h1>Полуприцепы-цистерны</h1><a href="#models">К моделям ↓</a></div>
      <section className="tank-feature">
        <div className="tank-machine"><Suspense fallback={null}><Scene view={detail?'bogie':'overview'} onInspect={()=>setDetail(true)}/></Suspense><small>↔　Потяните, чтобы повернуть</small></div>
        <div className="tank-details"><div aria-live="polite">
          {detail && <small>БЦМ-110.1</small>}
          <h2>{detail?'Трёхосная тележка':'БЦМ-110.1'}</h2>
          {!detail && <p>Полуприцеп-цистерна для светлых нефтепродуктов</p>}
          <strong>{detail?'22 000 кг':'32 м³'}</strong>
          <span>{detail?'Максимальная нагрузка на тележку':'Полезная вместимость'}</span>
          {detail && <p>Три оси с пневматической подвеской.</p>}
        </div><button onClick={()=>setDetail(!detail)}>{detail?'← Общий вид':'Осмотреть тележку'}</button></div>
      </section>
      <section id="models"><h2>Модели категории</h2><article><img src={sitePath('/images/special.jpg')} alt="БЦМ-110.1 с тягачом"/><div><h3>БЦМ-110.1</h3><p>Для светлых нефтепродуктов · 32 м³</p><a href={factory}>Заводские характеристики ↗</a></div></article></section>
    </div></main>
}
