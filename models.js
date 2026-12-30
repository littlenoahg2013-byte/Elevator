// One builder per character, each with its own shapes. update() animates.
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function part(g,geo,color,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m}
const ball=r=>new THREE.SphereGeometry(r,16,12), tube=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,12), cone=(r,h)=>new THREE.ConeGeometry(r,h,10);
const legs=(g,c,h)=>[-.18,.18].map(x=>part(g,tube(.1,.1,h),c,x,h/2,0));
const eyes=(g,y,z)=>[-.12,.12].forEach(x=>part(g,ball(.05),0x111111,x,y,z));
const BUILD={
 noel(g){const l=legs(g,0x17171c,.5);part(g,tube(.24,.34,.7),0x3b4a6b,0,.85,0);part(g,ball(.32),0x17171c,0,1.45,0);
  part(g,ball(.3),0xf4f4f4,0,1.63,.12,1.05,.65,.8); // fringe over the eyes
  [-.22,.22].forEach(x=>part(g,cone(.1,.2),0x17171c,x,1.8,-.05));
  const tail=part(g,ball(.3),0x17171c,0,1,-.5,1,2.2,1);part(tail,ball(.2),0xf4f4f4,0,0,-.17,.5,1.3,.7);return{l,tail}},
 clover(g){const l=legs(g,0x8a5a32,.7);part(g,tube(.25,.3,.65),0xb97a45,0,1.02,0);part(g,ball(.27),0xb97a45,0,1.6,0);
  part(g,ball(.14),0xe8cfa8,0,1.52,.23,1,.8,1.3);eyes(g,1.66,.24);
  for(let i=0;i<12;i++){const a=i*2.4;part(g,ball(.045),0xfff1d6,Math.sin(a)*.28,.78+i*.045,Math.cos(a)*.28)}
  [-1,1].forEach(s=>{part(g,tube(.03,.04,.4),0x6b4a2b,s*.15,1.98,0).rotation.z=-s*.4;part(g,cone(.09,.3),0xb97a45,s*.32,1.72,0).rotation.z=-s*1.2});
  return{l,tail:part(g,ball(.12),0xfff1d6,0,.9,-.33)}},
 sylvia(g){const l=legs(g,0x3f4752,.65);part(g,tube(.24,.42,.85),0xffffff,0,1.07,0);part(g,ball(.33),0xd9d9dd,0,1.75,0);
  part(g,ball(.15),0xffffff,0,1.67,.27,1.2,.8,1);eyes(g,1.82,.29);
  [-.22,.22].forEach(x=>part(g,ball(.11),0xd9d9dd,x,2.05,0));
  [[-.2,1.93,.2],[0,2.05,.1],[.2,1.93,.2],[.3,1.72,.1],[-.3,1.72,.1]].forEach(p=>part(g,ball(.045),0x44444c,...p));
  part(g,new THREE.BoxGeometry(.22,.06,.04),0xd1434b,0,1.25,.36);part(g,new THREE.BoxGeometry(.06,.22,.04),0xd1434b,0,1.25,.36);
  const tail=part(g,tube(.13,.13,1.1),0xd9d9dd,0,.8,-.6);tail.rotation.x=1;[-.3,0,.3].forEach(y=>part(tail,tube(.14,.14,.09),0x44444c,0,y,0));return{l,tail}},
 sugar(g){const l=legs(g,0x5a3d2b,.3);part(g,tube(.2,.25,.8),0xd9b98c,0,.7,0);part(g,tube(.23,.26,.3),0xe8679a,0,.6,0);
  part(g,ball(.27),0xf0dcb8,0,1.32,0,1.1,.95,1);part(g,ball(.2),0x5a3d2b,0,1.36,.1,1.35,.5,.95);
  eyes(g,1.37,.3);part(g,ball(.05),0xe8679a,0,1.25,.27);
  [-.22,.22].forEach(x=>part(g,ball(.09),0x5a3d2b,x,1.55,0));
  const tail=part(g,tube(.07,.13,.9),0x5a3d2b,0,.55,-.5);tail.rotation.x=1.2;return{l,tail}}
};
function makeCharacter(id){
 const g=new THREE.Group(),{l,tail}=BUILD[id](g),pace={noel:7,clover:5,sylvia:6,sugar:12}[id];
 g.userData.update=(t,p)=>{
  l.forEach((leg,i)=>leg.rotation.x=p.moving?Math.sin(t*pace+i*Math.PI)*.6:0);
  tail.rotation.z=Math.sin(t*pace/3)*(id==='sugar'?.5:.15);
  g.position.y=p.working?Math.abs(Math.sin(t*8))*.08:id==='sugar'&&!p.moving?Math.abs(Math.sin(t*3))*.08:0;
 };
 return g;
}
