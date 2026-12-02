import * as T from 'three';

// Metres. Shell sections and chassis stations are estimated from photographs.
export function createTrailer(){
  const model=new T.Group();
  const material=(color,metalness=.25)=>new T.MeshStandardMaterial({color,metalness,roughness:.46});
  const shell=material(0xd96116,.34), steel=material(0x555b61), trim=material(0x999fa4);
  const rubber=material(0x28292a,0), bogie=material(0x383c40), rim=material(0xa2a7aa,.72), accent=material(0x4a5056,.5);
  rubber.roughness=.90;
  function mesh(geometry,mat,x,y,z){
    const m=new T.Mesh(geometry,mat);
    m.position.set(x,y,z);model.add(m);return m;
  }
  function box(x,y,z,l,h,w,mat=steel){
    return mesh(new T.BoxGeometry(l,h,w),mat,x,y,z);
  }
  function cylinder(x,y,z,r,len,mat,axis){
    const m=mesh(new T.CylinderGeometry(r,r,len,48),mat,x,y,z);
    if(axis==='z')m.rotation.x=Math.PI/2;
    if(axis==='x')m.rotation.z=Math.PI/2;
    return m;
  }
  const sections=[];
  for(let i=0;i<=16;i++){
    const a=i*Math.PI/32;
    sections.push(new T.Vector2(Math.sin(a),-5.42+.48*(1-Math.cos(a))));
  }
  for(let i=0;i<=16;i++){
    const a=i*Math.PI/32;
    sections.push(new T.Vector2(Math.cos(a),4.96+.42*Math.sin(a)));
  }
  const tank=mesh(new T.LatheGeometry(sections,96),shell,0,2.32,0);
  tank.rotation.z=-Math.PI/2;tank.scale.set(.85,1,1.25);
  // Painted panels follow the curved sidewall on each side of the vessel.
  const paint=material(0xf1efea,.24);
  for(const start of [-.42,Math.PI-.42]){
    const band=mesh(new T.LatheGeometry(sections.slice(16,18),64,start,.84),paint,0,2.32,0);
    band.rotation.copy(tank.rotation);band.scale.set(.852,1,1.252);
  }
  for(const z of [-.46,.46]){
    box(-.12,3.20,z,10.45,.30,.055,shell);
    box(.4,1.18,z,10.1,.25,.14);
    for(const x of [-3,-1,1,3.8])box(x,1.46,z,.26,.42,.28);
    box(-2.48,.64,z,.19,1.05,.20);
    box(-2.48,.16,z,.13,.32,.13,trim);
    box(-2.48,.055,z,.39,.09,.34);
  }
  for(const x of [-3,-.6,2,4])cylinder(x,3.17,0,.35,.10,trim);
  box(-.9,.86,.89,1.62,.74,.54,shell);
  // Revolved cross-sections keep the tyre shoulder, bead and dished rim distinct.
  function turned(x,y,z,sign,profile,mat){
    const geometry=new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),72);
    const part=mesh(geometry,mat,x,y,z);
    part.rotation.x=sign*Math.PI/2;
    mat.side=T.DoubleSide;
  }
  for(const x of [1.60,2.84,4.08]){
    box(x,1.17,0,.17,.15,1.56);
    cylinder(x,.51,0,.098,2.12,bogie,'z');
    for(const sign of [-1,1]){
      const z=sign*.70, wz=sign*1.045;
      // Simplified external hanger and trailing arm; hidden joints are schematic.
      const hanger=new T.Shape();
      hanger.moveTo(-.22,0);hanger.lineTo(.19,0);hanger.lineTo(.10,-.36);
      hanger.lineTo(-.10,-.36);hanger.closePath();
      mesh(new T.ExtrudeGeometry(hanger,{depth:.15,bevelEnabled:false}),bogie,x-.27,1.13,z-.075);
      const arm=box(x,.65,z,.84,.13,.16,bogie);arm.rotation.z=-.22;
      cylinder(x-.28,.81,z,.074,.19,trim,'z');
      cylinder(x+.32,.88,z,.14,.35,bogie);
      const tyreProfile=[[.278,-.156],[.38,-.181],[.47,-.173],[.497,-.144],[.508,-.112]];
      for(const d of [-.074,-.024,.026,.076]){
        tyreProfile.push([.510,d-.006],[.502,d-.003],[.502,d+.003],[.510,d+.006]);
      }
      tyreProfile.push([.508,.114],[.497,.147],[.474,.168],[.414,.183],[.341,.177],[.287,.153],[.278,.137],[.278,-.156]);
      turned(x,.51,wz,sign,tyreProfile,rubber);
      turned(x,.51,wz,sign,[[.274,-.15],[.296,-.15],[.302,.14],[.297,.159],[.281,.157],[.263,.125],[.228,.052],[.204,.033]],rim);
      const disc=new T.Shape();
      disc.absarc(0,0,.226,0,2*Math.PI,false);
      for(let j=0;j<10;j++){
        const angle=j*Math.PI/5,hole=new T.Path();
        hole.absarc(.179*Math.cos(angle),.179*Math.sin(angle),.024,0,Math.PI*2,true);
        disc.holes.push(hole);
      }
      mesh(new T.ExtrudeGeometry(disc,{depth:.015,bevelEnabled:false,curveSegments:24}),rim,x,.51,wz+sign*.04);
      turned(x,.51,wz,sign,[[.109,.04],[.113,.065],[.082,.09],[.072,.124],[.063,.135],[0,.135]],bogie);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        cylinder(x+.126*Math.cos(a),.51+.126*Math.sin(a),wz+sign*.073,.016,.035,trim,'z');
      }
      cylinder(x,.51,wz+sign*.136,.041,.008,accent,'z');
      const arch=mesh(new T.CylinderGeometry(.57,.57,.39,48,1,true,0,Math.PI),steel,x,.51,wz);
      arch.geometry.rotateY(-Math.PI/2);arch.rotation.x=-Math.PI/2;
      arch.material.side=T.DoubleSide;
    }
  }
  for(const sign of [-1,1]){
    cylinder(2.94,1.36,sign*1.06,.086,4.15,steel,'x');
    for(const x of [1.05,2.85,4.85])cylinder(x,1.36,sign*1.06,.094,.055,trim,'x');
    box(4.66,.53,sign*1.04,.045,.68,.37,rubber);
  }
  box(5.60,.55,0,.35,.16,2.36);
  for(const z of [-.56,.56])box(5.23,.84,z,.72,.14,.15);
  for(const z of [.44,.78])box(5.39,2.23,z,.045,2.06,.045,trim);
  for(let y=1.34;y<3.25;y+=.28)box(5.39,y,.61,.045,.035,.38,trim);
  return {model,accent};
}
