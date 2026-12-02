import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createTrailer} from './trailer';


export default function TrailerScene({view,onInspect}){
  const host=useRef(null), controller=useRef(null);
  const [error,setError]=useState(false);
  const marker=useRef(null);
  useEffect(()=>{
    const root=host.current;
    let renderer;
    try{renderer=new T.WebGLRenderer({antialias:true});}catch{setError(true);return;}
    root.append(renderer.domElement);
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    const scene=new T.Scene();
    scene.background=new T.Color(0x222931);
    scene.fog=new T.FogExp2(0x222931,.033);
    const camera=new T.PerspectiveCamera(32,1,.08,160);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enablePan=false;controls.maxPolarAngle=Math.PI*.495;controls.minDistance=3;controls.maxDistance=70;
    if(onInspect){controls.enableZoom=false;renderer.domElement.style.touchAction='pan-y';}
    const anchor=new T.Vector3();
    const {model,accent}=createTrailer();scene.add(model);
    const studio=new RoomEnvironment();
    const pmrem=new T.PMREMGenerator(renderer);
    const environment=pmrem.fromScene(studio,.045);
    scene.environment=environment.texture;scene.environmentIntensity=.56;
    studio.dispose();pmrem.dispose();
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
    scene.add(new T.HemisphereLight(0xf2f5fc,0x70787e,.92));
    const key=new T.DirectionalLight(0xfff5e8,2.05);
    key.position.set(-4,8,5);key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-8,right:8,top:7,bottom:-7});
    key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.018;key.shadow.intensity=.27;
    scene.add(key);
    const edge=new T.DirectionalLight(0xc7ddf6,1.3);edge.position.set(3,5,-4);scene.add(edge);
    const inspection=new T.PointLight(0xf3f6ff,0,10,2);
    inspection.position.set(2.2,2.25,3.15);scene.add(inspection);
    const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x393e44,roughness:.94}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;scene.add(floor);
    function contactShadow(x,z,length,width,opacity){
      const shadow=new T.Mesh(new T.PlaneGeometry(length,width),new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{strength:{value:opacity}},
        vertexShader:'varying vec2 point; void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec2 point; uniform float strength; void main(){float a=max(0.,1.-dot(point,point));gl_FragColor=vec4(.03,.035,.04,strength*a*a);}'
      }));
      shadow.rotation.x=-Math.PI/2;shadow.position.set(x,-.004,z);scene.add(shadow);
    }
    contactShadow(.2,0,14,4.1,.48);
    for(const x of [1.60,2.84,4.08]){
      for(const z of [-1.045,1.045])contactShadow(x,z,.99,.68,.78);
    }
    let active='overview',motion,frame;
    function pose(name,animated=true){
      active=name;
      const close=name==='bogie',profile=name==='profile';
      const target=new T.Vector3(close?2.65:0,close?.92:1.65,0);
      const width=close?5.6:13.8;
      const distance=Math.max(close?5.7:11.6,width/(2*Math.tan(Math.PI*16/180)*camera.aspect));
      const direction=new T.Vector3(...(close?[.30,.13,1]:profile?[0,0,1]:[.44,.22,1])).normalize();
      const end=target.clone().addScaledVector(direction,distance);
      accent.color.set(close?0x356fb7:0x4a5056);
      inspection.intensity=close?9:0;
      if(animated&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        motion={start:performance.now(),from:camera.position.clone(),focus:controls.target.clone(),end,target};
      }else{motion=null;camera.position.copy(end);controls.target.copy(target);controls.update();}
    }
    controller.current=pose;
    controls.addEventListener('start',()=>{motion=null});
    function resize(){
      const {clientWidth:w,clientHeight:h}=root;
      camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);pose(active,false);
    }
    const observer=new ResizeObserver(resize);observer.observe(root);resize();
    function render(now){
      if(motion){
        const t=Math.min(1,(now-motion.start)/950),s=t*t*(3-2*t);
        camera.position.lerpVectors(motion.from,motion.end,s);controls.target.lerpVectors(motion.focus,motion.target,s);
        if(t===1)motion=null;
      }
      controls.update();renderer.render(scene,camera);
      if(marker.current){
        anchor.set(2.84,.50,camera.position.z>=0?1.25:-1.25).project(camera);
        marker.current.style.left=(anchor.x+1)*50+'%';
        marker.current.style.top=(1-anchor.y)*50+'%';
      }
      frame=requestAnimationFrame(render);
    }
    frame=requestAnimationFrame(render);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();environment.dispose();key.shadow.dispose();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.domElement.remove();controller.current=null};
  },[]);
  useEffect(()=>{controller.current?.(view)},[view]);
  return <div className="tr-canvas" ref={host}>{error && 'Для осмотра модели требуется WebGL 2.'}
    {onInspect && !error && view==='overview' && <button ref={marker} className="node-pin" onClick={onInspect} aria-label="Осмотреть тележку на модели">+</button>}</div>
}
