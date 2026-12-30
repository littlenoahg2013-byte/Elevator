// All rules live here. Clients only send intentions.
const C=require('./characters'), save=require('./save');
const players=new Map(); // secret token -> player
const state={phase:'lobby',floor:0,machines:[],crates:[]};
let nextId=1;
const now=()=>Date.now()/1000, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const online=()=>[...players.values()].filter(p=>p.res);
const rand=a=>(Math.random()*2-1)*a;
function join(token,name){
  let p=players.get(token);
  if(!p){p={token,id:nextId++,name:String(name||'Player').slice(0,16),char:'noel',x:rand(4),z:6,dir:0,
    ready:false,input:{},stam:100,cool:0,buff:{},check:null,stun:0};players.set(token,p)}
  p.gone=0; return p;
}
function spot(taken){
  let s,i=0; do{s={x:rand(16),z:rand(14)-1}}while(++i<50&&taken.some(t=>dist(s,t)<5)); taken.push(s); return s;
}
function startFloor(n){
  state.phase='floor';state.floor=n;const taken=[{x:0,z:14}];
  state.machines=Array.from({length:2+Math.floor((n-1)/2)},()=>({...spot(taken),p:0}));
  state.crates=Array.from({length:8},()=>spot(taken));
  online().forEach((p,i)=>Object.assign(p,{x:i*1.5-2,z:14,check:null}));
}
const done=()=>state.phase==='floor'&&state.machines.every(m=>m.p>=100);
function action(p,a){
  if(a.type==='input') p.input={x:Math.sign(+a.x||0),z:Math.sign(+a.z||0),run:!!a.run,repair:!!a.repair};
  if(a.type==='char'&&state.phase==='lobby'&&Object.hasOwn(C,a.char)){p.char=a.char;p.ready=false}
  if(a.type==='ready'&&state.phase==='lobby') p.ready=!p.ready;
  if(a.type==='check'&&p.check){
    const c=p.check, at=(now()-c.start)/c.dur;
    if(at>=c.from-.06&&at<=c.from+c.size+.06) c.m.p=Math.min(99.9,c.m.p+3); else fail(p);
    p.check=null;
  }
  if(a.type==='ability'&&state.phase==='floor'&&now()>p.cool){
    const t=now(), near=online().filter(o=>dist(o,p)<6);
    if(p.char==='noel') p.buff.focus=t+8;
    if(p.char==='clover') near.forEach(o=>o.buff.calm=t+10);
    if(p.char==='sugar') p.buff.zoom=t+3;
    if(p.char==='sylvia'){const m=state.machines.find(m=>m.p<100&&dist(m,p)<4);if(!m)return;m.p=Math.min(99.9,m.p+15)}
    p.cool=t+30;
  }
}
function fail(p){p.check.m.p=Math.max(0,p.check.m.p-8);p.stun=now()+1.5}
function reward(list,coins,key){list.forEach(p=>{const s=save.profile(p.token);s.coins+=coins;s[key]++});save.write()}
function tick(dt){
  const t=now(), team=online();
  for(const [k,p] of players) if(!p.res&&p.gone&&t-p.gone>90) players.delete(k); // reconnect window
  if(!team.length){ if(!players.size) Object.assign(state,{phase:'lobby',floor:0,machines:[],crates:[]}); return }
  if(state.phase==='lobby'&&team.every(p=>p.ready)) startFloor(1);
  const workers=new Map();
  for(const p of team){
    const c=C[p.char], i=p.input, moving=!!(i.x||i.z), run=i.run&&moving&&p.stam>0;
    p.stam=Math.max(0,Math.min(c.stamina,p.stam+(run?-25:12)*dt));
    if(moving&&t>p.stun){
      const v=c.speed*(run?1.5:1)*(p.buff.zoom>t?1.6:1)*dt/Math.hypot(i.x,i.z);
      const x=Math.max(-19,Math.min(19,p.x+i.x*v)), z=Math.max(-19,Math.min(19,p.z+i.z*v));
      if(!state.crates.some(o=>dist(o,{x,z})<1.2)){p.x=x;p.z=z}
      p.dir=Math.atan2(i.x,i.z);
    }
    p.moving=moving;
    const m=i.repair&&!moving&&t>p.stun&&state.machines.find(m=>m.p<100&&dist(m,p)<c.reach);
    p.working=!!m;
    if(p.check&&(t-p.check.start>p.check.dur||p.check.m!==m)){fail(p);p.check=null}
    if(m){
      m.p+=c.repair*dt; if(!workers.has(m))workers.set(m,[]); workers.get(m).push(p);
      if(!p.check&&!(p.buff.focus>t)&&Math.random()<.2*dt)
        p.check={m,start:t,dur:1.6,from:.4+Math.random()*.2,size:c.zone*(p.buff.calm>t?1.4:1)};
    }
  }
  for(const [m,w] of workers) if(m.p>=100){m.p=100;reward(w,5,'machines');w.forEach(p=>p.check=null)}
  if(done()&&team.every(p=>Math.abs(p.x)<4&&p.z<-15)){reward(team,10,'floors');startFloor(state.floor+1)}
}
function view(me){
  const s=save.profile(me.token), t=now();
  return {...state,open:done(),you:me.id,coins:s.coins,total:s.machines,stam:me.stam,
    cool:Math.max(0,me.cool-t),check:me.check&&{age:t-me.check.start,dur:me.check.dur,from:me.check.from,size:me.check.size},
    players:online().map(({id,name,char,x,z,dir,ready,moving,working})=>({id,name,char,x,z,dir,ready,moving,working}))};
}
module.exports={players,join,action,tick,view,state};
