const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../docs/game.js'), 'utf8');

test('pursuit reports only active drones, avoids repeat announcements, and clears out of a run', () => {
  let Scene, value='No pursuit', writes=0, active=false;
  const label={get textContent(){return value;},set textContent(next){value=next;writes++;},
    classList:{toggle(key,on){assert.equal(key,'active');active=on;}}};
  const nodes=Object.fromEntries(['cells','hull','clock','gate'].map(id=>[id,{classList:{toggle(){}}}]));
  nodes.pursuit=label;
  vm.runInNewContext(source,{
    window:{Phaser:true},document:{getElementById:id=>nodes[id]},
    Phaser:{Scene:class {},Game:class {constructor(config){Scene=config.scene;}},
      Scale:{FIT:0,CENTER_BOTH:0}},
  });
  const scene=new Scene();
  Object.assign(scene,{running:true,patrols:[{follow:.82},{follow:0,cooldown:2.65}],
    level:{time:40},t:0,cells:[{}],count:0,hull:3});
  scene.hud();
  assert.equal(value,'1 drone pursuing');
  assert.equal(active,true);
  scene.hud();
  assert.equal(writes,1);
  scene.patrols[1].follow=.1;
  scene.hud();
  assert.equal(value,'2 drones pursuing');
  scene.patrols[0].follow=0;
  scene.patrols[1].follow=0;
  scene.hud();
  assert.equal(value,'No pursuit');
  assert.equal(active,false);
  scene.running=false;
  scene.patrols[0].follow=.5;
  scene.hud();
  assert.equal(writes,3);
});
