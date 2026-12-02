import React, {useEffect, useRef, useState} from 'react';
import {deliveryImage,imageInfo,responsiveImage} from './imageAssets';

// Keep photo links and gallery controls on the parent, rather than exposing
// an HTML image hover target to browser toolbars. Preserve lazy loading.
export default function Photo({src,alt='',loading,full=false,className='',style,...props}) {
  const host=useRef(null),[visible,setVisible]=useState(loading!=='lazy');
  const [pixels,setPixels]=useState(720);
  useEffect(()=>{
    if(full||!host.current)return;
    const info=imageInfo(src);
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      const ratio=info?info.width/info.height:1;
      setPixels(Math.ceil(Math.max(width,height*ratio)*Math.min(devicePixelRatio,2)));
    });
    observer.observe(host.current);return()=>observer.disconnect();
  },[src,full]);
  useEffect(()=>{
    if(visible||!host.current)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setVisible(true);observer.disconnect();}
    },{rootMargin:'180px'});
    observer.observe(host.current);
    return()=>observer.disconnect();
  },[visible,src]);
  return <span {...props} ref={host} role={alt?'img':undefined} aria-label={alt||undefined}
    aria-hidden={alt?undefined:true} data-src={src} className={`site-photo ${className}`}
    style={{...style,backgroundImage:visible?`url("${full?deliveryImage(src):responsiveImage(src,pixels)}")`:undefined}}/>;
}
