import {sitePath,appPath} from './sitePaths';
import React,{useState} from 'react';
import TrailerScene from './TrailerScene';
import './trailer.css';
export default function TrailerPreview(){
  const [view,select]=useState('overview');
  return <main className="tr-preview"><a href={sitePath('/polupritsepy-cisterny')}>← Полуприцепы-цистерны</a><h1>БЦМ-110.1</h1><p>Полуприцеп-цистерна для светлых нефтепродуктов · 32 м³</p>
    <div className={'tr-gallery '+(view==='profile'?'compare':'')}><TrailerScene view={view}/>{view==='profile'&&<figure><img src={sitePath('/images/special.jpg')} alt="Фотография автопоезда с цистерной, передние три четверти"/><figcaption>Заводская фотография · вид под углом</figcaption></figure>}</div>
    <nav>{[['overview','Общий вид'],['profile','Профиль'],['bogie','Осмотреть тележку']].map(([id,label])=><button key={id} aria-pressed={view===id} onClick={()=>select(id)}>{label}</button>)}</nav>
    <div aria-live="polite">{view==='bogie'?<p><b>22 000 кг</b> · Максимальная нагрузка на трёхосную тележку. Свет выделяет ходовую часть и её крепления к раме.</p>:<p>Потяните модель, чтобы повернуть. Габариты по каталогу — 11 550 × 2 500 × 3 350 мм.</p>}</div></main>
}
