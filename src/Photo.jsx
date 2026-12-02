import React, {useEffect, useRef, useState} from 'react';

// Keep photo links and gallery controls on the parent, rather than exposing
// an HTML image hover target to browser toolbars. Preserve lazy loading.
export default function Photo({src,alt='',loading,className='',style,...props}) {
  const host=useRef(null),[visible,setVisible]=useState(loading!=='lazy');
  useEffect(()=>{
    if(visible||!host.current)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setVisible(true);observer.disconnect();}
    },{rootMargin:'350px'});
    observer.observe(host.current);
    return()=>observer.disconnect();
  },[visible,src]);
  return <span {...props} ref={host} role={alt?'img':undefined} aria-label={alt||undefined}
    aria-hidden={alt?undefined:true} data-src={src} className={`site-photo ${className}`}
    style={{...style,backgroundImage:visible?`url("${src}")`:undefined}}/>;
}
