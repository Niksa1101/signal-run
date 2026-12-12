const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../docs/game.js'), 'utf8');

function loadGame(storage) {
  const ui = Object.fromEntries(['mode','title','brief','start','overlay','pause','pursuit']
    .map(id => [id, {textContent:'', focus(){},classList:{toggle(){}}}]));
  let Scene;
  const window = {Phaser:true};
  Object.defineProperty(window, 'localStorage', {get: () => storage()});
  vm.runInNewContext(source, {
    window,
    document:{getElementById:id=>ui[id]},
    Phaser:{Scene:class {}, Game:class {constructor(config){Scene=config.scene;}},
      Scale:{FIT:0,CENTER_BOTH:0}},
  });

  return (stage, elapsed, earlier=0, win=true) => {
    const scene = new Scene();
    Object.assign(scene,{stage,t:elapsed,completed:earlier,hull:3,count:0,cells:[],
      level:{name:['Dock','Foundry','Reactor'][stage]}});
    scene.end(win);
    return ui.brief.textContent;
  };
}

function mockStorage(initial=null) {
  let value=initial;
  let writes=0;
  return {
    getItem:()=>value,
    setItem:(_, newValue)=>{value=newValue;writes++;},
    writes:()=>writes,
  };
}

test('finish screen saves a full-clear time and restores it after reload', () => {
  const storage=mockStorage();
  const play=loadGame(()=>storage);
  assert.match(play(2,20.6,31.7), /New personal best: 52\.3s/);
  assert.equal(storage.getItem(),'52300');
  const reloaded=loadGame(()=>storage);
  assert.match(reloaded(2,25,31), / Personal best: 52\.3s/);
  assert.doesNotMatch(reloaded(2,22,30.3), /New personal best/);
  assert.equal(storage.writes(),1);
  assert.match(reloaded(2,19.3,29.6), /New personal best: 48\.9s/);
  assert.equal(storage.getItem(),'48900');
});

test('partial clears and failed attempts never create a record', () => {
  const storage=mockStorage();
  const play=loadGame(()=>storage);
  assert.doesNotMatch(play(0,15), /personal best/i);
  assert.doesNotMatch(play(2,33,32,false), /personal best/i);
  assert.equal(storage.writes(),0);
});

test('invalid and blocked storage do not prevent the finish screen from working', () => {
  const storage=mockStorage('not a time');
  assert.match(loadGame(()=>storage)(2,20,30), /New personal best: 50\.0s/);
  const play=loadGame(()=>{throw Error('Storage unavailable');});
  assert.match(play(2,20,30), /New personal best: 50\.0s/);
  assert.match(play(2,25,30), / Personal best: 50\.0s/);
});
