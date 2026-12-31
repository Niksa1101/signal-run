'use strict';
const $=id=>document.getElementById(id);
const W=480,H=530;
const levels=[
 {name:'Dock',color:0x8eefff, bg:0x0c1923, time:40,speed:67,spawn:[240,471],gate:[386,73],
  cells:[[75,415],[77,275],[108,88],[399,187],[395,405]],drones:3},
 {name:'Foundry',color:0xffbf73,bg:0x231a19,time:37,speed:85,spawn:[240,471],gate:[80,67],
  cells:[[398,419],[83,404],[65,244],[395,280],[385,97],[215,115]],drones:4},
 {name:'Reactor',color:0xc5a3ff,bg:0x191525,time:34,speed:104,spawn:[240,471],gate:[241,60],
  cells:[[425,426],[55,421],[65,257],[413,252],[79,77],[399,84],[240,213]],drones:5}
];
// True when the centers of a and b are less than r playfield units apart.
const hit=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const recordKey='signal-run.best-active-flight-ms.v1';
function readRecord(){
  try {
    const ms=Number(window.localStorage.getItem(recordKey));
    return Number.isSafeInteger(ms)&&ms>0?ms:0;
  } catch { return 0; }
}
let bestFlight=readRecord();
// Re-read storage first so a faster time saved by another tab is kept.
function recordFlight(seconds){
  const ms=Math.round(seconds*1000);
  if (!Number.isSafeInteger(ms)||ms<=0) return '';
  const saved=readRecord();
  if(saved&&(!bestFlight||saved<bestFlight))bestFlight=saved;
  const improved=!bestFlight||ms<bestFlight;
  if(improved){
    bestFlight=ms;
    try { window.localStorage.setItem(recordKey,String(ms)); }
    catch { /* Keep the record in memory when storage is unavailable. */ }
  }
  return (improved?' New personal best: ':' Personal best: ')+(bestFlight/1000).toFixed(1)+'s.';
}
if (!window.Phaser){$('start').textContent='Game engine unavailable';$('brief').textContent='Check your connection and reload to try again.';}
else {
class Run extends Phaser.Scene {
  constructor(){super('run');}
  create(){
    this.map=this.add.graphics().setDepth(-1);
    this.art=this.add.graphics();
    this.fx=this.add.graphics().setDepth(2);
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','SPACE']);
    this.input.on('pointerdown',p=>this.setGoal(p));
    this.input.on('pointermove',p=>{if(p.isDown)this.setGoal(p);});
    $('start').onclick=()=>this.begin();
    $('pause').onclick=() => this.togglePause();
    $('resume').onclick=() => this.togglePause();
    const pauseKey = event => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.code !== 'Escape' && event.code !== 'KeyP') return;
      if (this.togglePause()) event.preventDefault();
    };
    window.addEventListener('keydown', pauseKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', pauseKey));
    $('start').disabled=false;$('start').textContent='Start mission';
    this.stage=0;this.completed=0;this.finished=false;this.loadSector();
  }
  loadSector(){
    this.level=levels[this.stage];
    const {spawn,gate,drones,cells}=this.level;
    this.ship={x:spawn[0],y:spawn[1],angle:-Math.PI/2};
    this.gate={x:gate[0],y:gate[1]};
    this.patrols=Array.from({length:drones},()=>Patrol.spawn(W,H,this.ship,this.gate));
    this.cells=cells.map(([x,y])=>({x,y,on:true}));
    this.t=0;this.hull=3;this.count=0;this.goal=null;this.inv=0;this.sparks=[];this.running=false;this.paused=false;
    $('sector').textContent=String(this.stage+1).padStart(2,'0')+' / '+this.level.name;

    document.querySelectorAll('.steps li').forEach((el,i)=>{
      el.classList.toggle('active',i===this.stage);
      el.classList.toggle('cleared',i<this.stage);
    });
    this.hud();this.drawMap();this.draw(0);
  }
  begin(){
    if(this.finished){this.stage=0;this.completed=0;this.finished=false;}
    this.loadSector();this.running=true;$('overlay').hidden=true;$('start').blur();
    $('pause').hidden=false;
  }
  togglePause(){
    if (!this.running) return false;
    this.paused=!this.paused;
    this.goal=null;
    $('pause-overlay').hidden=!this.paused;
    $('pause').hidden=this.paused;
    $(this.paused?'resume':'pause').focus({preventScroll:true});
    return true;
  }
  setGoal(p){if(this.running&&!this.paused)this.goal={x:Phaser.Math.Clamp(p.x,23,W-23),y:Phaser.Math.Clamp(p.y,30,H-24)};}
  pursuit(count){
    const label=$('pursuit');
    const next=count===0?'No pursuit':count===1?'1 drone pursuing':count+' drones pursuing';
    if(label.textContent!==next) label.textContent=next;
    label.classList.toggle('active',count>0);
  }
  hud(){
    this.pursuit(this.running?this.patrols.filter(drone=>drone.follow>0).length:0);
    const n=this.cells.length,seconds=Math.max(0,Math.ceil(this.level.time-this.t));
    const gate=this.count===n?'Gate open':'Gate locked';
    const values={cells:this.count+' / '+n,hull:String(this.hull),clock:seconds+'s',gate};
    for(const [id,value] of Object.entries(values))if($(id).textContent!==value)$(id).textContent=value;
    $('gate').classList.toggle('open',this.count===n);
    $('clock').classList.toggle('low',seconds<=8);
    $('hull').classList.toggle('low',this.hull<=1);
  }
  end(win){
    this.running=false;
    $('pause').hidden=true;
    this.pursuit(0);
    if(win)this.completed+=this.t;
    const last=win&&this.stage===levels.length-1;
    this.finished=last;
    $('mode').textContent=last?'Station cleared':win?'Sector cleared':'Signal lost';
    $('title').textContent=last?'Run complete':win?'Gate secured':this.hull?'Time ran out':'Hull lost';
    $('brief').textContent=last?'All three sectors cleared in '+this.completed.toFixed(1)+'s of active flight.'+recordFlight(this.completed):
      win?this.level.name+' is clear. Next: '+levels[this.stage+1].name+'. Your hull will be restored.':
      this.count+' / '+this.cells.length+' recovered. Retry '+this.level.name+' without losing earlier sectors.';
    if(win&&!last){this.stage++;$('start').textContent='Enter '+levels[this.stage].name;}
    else $('start').textContent=last?'Play again':'Retry '+this.level.name;
    $('overlay').hidden=false;$('start').focus({preventScroll:true});
  }
  burst(o,color,n){
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,v=Phaser.Math.Between(40,120);
      this.sparks.push({x:o.x,y:o.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.48,color});
    }
  }
  update(_,delta){
    if(!this.running||this.paused)return;
    // Cap long frames so a stall cannot make the simulation jump ahead.
    const dt=Math.min(delta,40)/1000;
    this.t+=dt;this.inv=Math.max(0,this.inv-dt);
    const k=this.keys,p=this.ship;
    let x=+(k.D.isDown||k.RIGHT.isDown)-+(k.A.isDown||k.LEFT.isDown);
    let y=+(k.S.isDown||k.DOWN.isDown)-+(k.W.isDown||k.UP.isDown);
    if(x||y)this.goal=null;
    else if(this.goal){x=this.goal.x-p.x;y=this.goal.y-p.y;if(Math.hypot(x,y)<5){this.goal=null;x=y=0;}}
    if(x||y){
      p.angle=Math.atan2(y,x);const d=Math.hypot(x,y);
      const step=this.goal?Math.min(235*dt,d):235*dt;
      p.x=Phaser.Math.Clamp(p.x+x/d*step,22,W-22);
      p.y=Phaser.Math.Clamp(p.y+y/d*step,27,H-22);
    }
    for(const c of this.cells)if(c.on&&hit(p,c,23)){c.on=false;this.count++;this.burst(c,0xcfff83,12);}
    for(const d of this.patrols){
      Patrol.step(d,p,this.level.speed,dt,W,H);
      // inv gives a short grace period so one contact costs one hull point.
      if(this.inv===0&&hit(p,d,28)){this.inv=1.15;this.hull--;this.burst(p,0xff796f,16);this.cameras.main.shake(120,.006);}
    }
    this.sparks=this.sparks.filter(s=>s.life>0);
    for(const s of this.sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;}
    this.hud();this.draw(this.t);
    if(this.hull===0||this.t>=this.level.time)this.end(false);
    else if(this.count===this.cells.length&&hit(p,this.gate,30))this.end(true);
  }
  drawMap(){
    const g=this.map;g.clear();
    const accent=this.level.color;
    g.fillStyle(this.level.bg);g.fillRect(0,0,W,H);
    for(let x=24;x<W;x+=24)for(let y=24;y<H;y+=24){
      g.fillStyle(0xb9c2b0,.23);g.fillRect(x,y,1,1);
    }
    // Station survey marks, not obstacles or patrol ranges.
    g.lineStyle(1,accent,.28);
    for(const x of [12,W-12])for(let y=18;y<H;y+=12){
      const size=(y-18)%48===0?9:4, side=x===12?1:-1;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+size*side,y);g.strokePath();
    }
    g.lineStyle(1,accent,.16);
    for(const y of [128,265,402]){
      g.beginPath();g.moveTo(28,y);g.lineTo(W-28,y);g.strokePath();
    }
  }
  draw(t){
    const g=this.art,GATE=this.gate;
    g.clear();
    for(const d of this.patrols){
      g.fillStyle(d.follow?0xffa06d:0xd17768);g.fillCircle(d.x,d.y,11);
      g.fillStyle(0x271e20);g.fillCircle(d.x,d.y,7);
      g.fillStyle(d.follow?0xffd1a5:0xe2a292);g.fillCircle(d.x+Math.cos(d.angle)*5,d.y+Math.sin(d.angle)*5,3);
      if(d.follow>0){
        // Shape and contrast indicate active pursuit even without hue.
        g.fillStyle(0xfff5de);g.fillCircle(d.x,d.y-20,7);
        g.fillStyle(0x271e20);g.fillRect(d.x-1,d.y-24,2,5);g.fillRect(d.x-1,d.y-18,2,2);
      }
    }
    const open=this.count===this.cells.length, gateColor=open?0xcfff83:0x668995;
    g.fillStyle(gateColor,open?.16:.10);g.fillRoundedRect(GATE.x-29,GATE.y-24,58,48,9);
    g.lineStyle(open?3:2,gateColor);g.strokeRoundedRect(GATE.x-29,GATE.y-24,58,48,9);
    for(let i=-1;i<=1;i++){g.fillStyle(gateColor,open?.92:.55);g.fillRect(GATE.x+i*9-2,GATE.y-8,4,16);}
    if(open){g.lineStyle(2,gateColor,.6);g.strokeCircle(GATE.x,GATE.y,33+Math.sin(t*7)*4);}
    for(let i=0;i<this.cells.length;i++){
      const c=this.cells[i];if(!c.on)continue;
      const y=c.y+Math.sin(t*4+i)*3;
      g.lineStyle(1,0xcfff83,.42);g.strokeCircle(c.x,y,15);
      g.fillStyle(0xcfff83);g.fillPoints([{x:c.x,y:y-12},{x:c.x+9,y},{x:c.x,y:y+12},{x:c.x-9,y}],true);
      g.fillStyle(0xf2ffcf);g.fillCircle(c.x,y,3);
    }
    if(this.goal){g.lineStyle(1,0x86caff,.7);g.strokeCircle(this.goal.x,this.goal.y,8);}
    const p=this.ship, a=p.angle;
    if(this.inv<=0||Math.floor(t*18)%2===0){
      const point=(r,off)=>({x:p.x+r*Math.cos(a+off),y:p.y+r*Math.sin(a+off)});

      g.fillStyle(0xeff0d6);g.fillPoints([point(16,0),point(13,2.34),point(5,Math.PI),point(13,-2.34)],true);
      g.fillStyle(0xffffff);g.fillCircle(p.x+Math.cos(a)*3,p.y+Math.sin(a)*3,3);
    }
    this.fx.clear();
    for(const s of this.sparks){this.fx.fillStyle(s.color,Math.max(0,s.life/.48));this.fx.fillRect(s.x,s.y,3,3);}
  }
}
new Phaser.Game({type:Phaser.CANVAS,parent:'game',width:W,height:H,backgroundColor:'#0c1923',
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
  scene:Run,input:{touch:true}});
}
