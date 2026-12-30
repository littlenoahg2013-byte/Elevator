const $=id=>document.getElementById(id);
const make=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
// ?guest gives a second tab its own player for testing
const token=location.search==='?guest'?make():(localStorage.elevatorToken||=make());
const name=prompt('Your name?')||'Player';
const send=o=>fetch('/action',{method:'POST',body:JSON.stringify({...o,token})});
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,200);
const gl=new THREE.WebGLRenderer({antialias:true});gl.setSize(innerWidth,innerHeight);document.body.prepend(gl.domElement);
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();gl.setSize(innerWidth,innerHeight)};
scene.add(new THREE.HemisphereLight(0xffffff,0x445566,1));
let world=new THREE.Group(), layout='', S, got=0, machines=[], doors=[]; const avatars=new Map();
const box=(w,h,d,c,x,y,z)=>part(world,new THREE.BoxGeometry(w,h,d),c,x,y,z);
function buildWorld(){
  scene.remove(world);world=new THREE.Group();scene.add(world);
  const city=S.phase==='lobby';scene.background=new THREE.Color(city?0x8ec5e8:0x2b3036);
  box(40,.2,40,city?0x6d737a:0x8b8f93,0,-.1,0);
  if(city) for(let i=-18;i<=18;i+=6) box(4,6+(i*i)%9,3,0x55708a,i,3+(i*i)%9/2,-21);
  else{[-20,20].forEach(x=>box(.5,4,40,0x777c80,x,2,0));box(40,4,.5,0x777c80,0,2,-20);
    for(let z=-15;z<=15;z+=10) part(world,tube(.3,.3,39),0xa0643c,0,4,z).rotation.z=Math.PI/2}
  S.crates.forEach(c=>box(1.6,1.6,1.6,0x6a5a48,c.x,.8,c.z));
  machines=S.machines.map(m=>{box(1.6,1.4,1,0x4a5560,m.x,.7,m.z);
    return{lamp:part(world,ball(.22),0xff4444,m.x,1.7,m.z),bar:box(1.5,.15,.15,0xf2b134,m.x,2.1,m.z)}});
  box(8,5,.4,0x333a40,0,2.5,-19.6);
  doors=[-1.5,1.5].map(x=>box(3,4,.3,0xc7ccd1,x,2,-19.2));
}
function update(){
  const key=S.phase+S.floor; if(key!==layout){layout=key;buildWorld()}
  S.machines.forEach((m,i)=>{machines[i].bar.scale.x=Math.max(.01,m.p/100);if(m.p>=100)machines[i].lamp.material.color.set(0x5bd18b)});
  doors.forEach((d,i)=>d.position.x=(i?1:-1)*(S.open?3.6:1.5));
  for(const p of S.players){
    let a=avatars.get(p.id);
    if(!a||a.char!==p.char){if(a)scene.remove(a.mesh);a={char:p.char,mesh:makeCharacter(p.char)};a.mesh.position.set(p.x,0,p.z);scene.add(a.mesh);avatars.set(p.id,a)}
    a.p=p;
  }
  for(const [id,a] of avatars) if(!S.players.some(p=>p.id===id)){scene.remove(a.mesh);avatars.delete(id)}
  const fixed=S.machines.filter(m=>m.p>=100).length;
  $('hud').textContent=(S.phase==='lobby'?'City lobby':`Floor ${S.floor}\nMachines ${fixed}/${S.machines.length}\n${S.open?'Elevator open. Everyone get in.':'Repair the machines.'}`)+
    `\nCoins ${S.coins}\nMachines fixed all time ${S.total}\nStamina ${S.stam|0}\nAbility ${S.cool?Math.ceil(S.cool)+'s':'ready (Q)'}\n\n`+
    S.players.map(p=>`${p.name} (${p.char})${S.phase==='lobby'&&p.ready?' ready':''}`).join('\n')+'\n\nWASD move, Shift run\nHold E repair, Space skill check';
  $('lobby').hidden=S.phase!=='lobby';$('check').hidden=!S.check;
  const me=S.players.find(p=>p.id===S.you);
  document.querySelectorAll('[data-c]').forEach(b=>b.className=b.dataset.c===me?.char?'on':'');
  $('ready').className=me?.ready?'on':'';
}
const es=new EventSource(`/events?token=${token}&name=${encodeURIComponent(name)}`);
es.onmessage=e=>{S=JSON.parse(e.data);got=performance.now();update()};
es.onerror=()=>$('hud').textContent='Connection lost. Reconnecting…';
fetch('/characters').then(r=>r.json()).then(C=>Object.entries(C).forEach(([id,c])=>{
  const b=document.createElement('button');b.dataset.c=id;b.textContent=c.name;b.title=c.ability;
  b.onclick=()=>{send({type:'char',char:id});b.blur()};$('chars').append(b)}));
$('ready').onclick=()=>{send({type:'ready'});$('ready').blur()};
const keys={};let last='';
function input(){const o={type:'input',x:!!keys.KeyD-!!keys.KeyA,z:!!keys.KeyS-!!keys.KeyW,run:!!keys.ShiftLeft,repair:!!keys.KeyE},s=JSON.stringify(o);if(s!==last){last=s;send(o)}}
onkeydown=e=>{if(e.repeat)return;keys[e.code]=true;if(e.code==='Space')send({type:'check'});if(e.code==='KeyQ')send({type:'ability'});input()};
onkeyup=e=>{keys[e.code]=false;input()};
onblur=()=>{for(const k in keys)keys[k]=false;input()};
(function draw(ms){
  requestAnimationFrame(draw);if(!S)return;
  for(const a of avatars.values()){const m=a.mesh;m.userData.update((ms||0)/1000,a.p);
    m.position.x+=(a.p.x-m.position.x)*.3;m.position.z+=(a.p.z-m.position.z)*.3;m.rotation.y=a.p.dir;
    if(a.p.id===S.you){cam.position.set(m.position.x,9,m.position.z+10);cam.lookAt(m.position.x,1,m.position.z)}}
  if(S.check){const c=S.check,at=(c.age+(performance.now()-got)/1000)/c.dur;
    $('zone').style.cssText=`left:${c.from*100}%;width:${c.size*100}%`;$('needle').style.left=Math.min(100,at*100)+'%'}
  gl.render(scene,cam);
})();

// Touch buttons act like held keys
const pad=document.createElement('div');pad.id='pad';document.body.append(pad);
[['◀','KeyA',1,2],['▲','KeyW',2,1],['▼','KeyS',2,2],['▶','KeyD',3,2],['Run','ShiftLeft',5,1],['Fix','KeyE',6,1],['Check','Space',5,2],['Skill','KeyQ',6,2]]
.forEach(([label,code,col,row])=>{
  const b=document.createElement('button');b.textContent=label;b.style.gridArea=`${row}/${col}`;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);onkeydown({code})};
  b.onpointerup=b.onpointercancel=()=>onkeyup({code});pad.append(b)});
