const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../docs/game.js'), 'utf8');

function setup() {
  const listeners = {};
  const ui = Object.fromEntries(['start', 'overlay', 'pause', 'resume', 'pause-overlay']
    .map(id => [id, {hidden: id !== 'overlay', focus(){this.focused=true;}, blur(){}}]));
  let Scene;
  const window = {Phaser:true, addEventListener(type, listener){listeners[type]=listener;}};
  const keys = Object.fromEntries('W,A,S,D,UP,DOWN,LEFT,RIGHT'.split(',').map(k=>[k,{isDown:false}]));
  let patrolTicks = 0;
  vm.runInNewContext(source, {
    window, document:{getElementById:id=>ui[id]},
    Patrol:{step(){patrolTicks++;}},
    Phaser:{Scene:class {}, Game:class {constructor(config){Scene=config.scene;}},
      Math:{Clamp:(n,lo,hi)=>Math.max(lo,Math.min(hi,n))}, Scale:{FIT:0,CENTER_BOTH:0}},
  });
  const scene = new Scene();
  scene.add = {graphics:()=>({setDepth(){return this;}})};
  scene.input = {on(){},keyboard:{addKeys:()=>keys,addCapture(){}}};
  scene.events = {once(){}};
  scene.loadSector = function(){
    Object.assign(this,{running:false,paused:false,t:4,hull:3,inv:0,count:0,goal:null,
      cells:[{on:true,x:20,y:20}],level:{time:40,speed:67},patrols:[{x:10,y:10}],
      ship:{x:240,y:471}, sparks:[]});
  };
  scene.hud=()=>{};
  scene.draw=()=>{};
  scene.create();
  function press(code, extra={}) {
    let consumed=false;
    listeners.keydown({code,preventDefault(){consumed=true;},...extra});
    return consumed;
  }
  return {scene,ui,press,patrolTicks:()=>patrolTicks};
}

test('touch buttons pause gameplay and resume the same sector, clock and ship', () => {
  const {scene,ui,patrolTicks}=setup();
  ui.start.onclick();
  scene.setGoal({x:380,y:70});
  ui.pause.onclick();
  assert.equal(ui['pause-overlay'].hidden,false);
  assert.equal(ui.resume.focused,true);
  scene.setGoal({x:20,y:20});
  scene.update(0, 30_000);
  assert.equal(scene.goal,null);
  assert.equal(scene.t,4);
  assert.equal(scene.ship.x,240);
  assert.equal(scene.count,0);
  assert.equal(patrolTicks(),0);
  ui.resume.onclick();
  assert.equal(ui['pause-overlay'].hidden,true);
  assert.equal(ui.pause.focused,true);
  scene.update(30_000, 20);
  assert.equal(scene.t,4.02);
  assert.equal(scene.ship.x,240);
  assert.equal(patrolTicks(),1);
});

test('P and Escape toggle only during a mission and ignore repeat and modifiers', () => {
  const {scene,ui,press}=setup();
  assert.equal(press('Escape'),false);
  ui.start.onclick();
  assert.equal(press('KeyP',{ctrlKey:true}),false);
  assert.equal(press('KeyP'),true);
  assert.equal(scene.paused,true);
  assert.equal(press('KeyP',{repeat:true}),false);
  assert.equal(scene.paused,true);
  assert.equal(press('Escape'),true);
  assert.equal(scene.paused,false);
});
