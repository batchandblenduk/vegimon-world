import { defaultState } from './data.js';
import { CaveMinigame } from './minigames/cave.js';
import { VegimonWorld3D } from './world3d.js';

const state = defaultState();
const world3d = new VegimonWorld3D(document.getElementById('three-wrap'));

const caveWrap = document.getElementById('cave-wrap');
const cave = new CaveMinigame({
  canvas: document.getElementById('cave-canvas'),
  hudEl: document.getElementById('cave-hud'),
  onSfx: () => {},
  onExit: () => caveWrap.classList.remove('active'),
  onComplete: (reward) => {
    state.coins += reward.coins;
    state.bag[reward.cuts.name] = (state.bag[reward.cuts.name] || 0) + reward.cuts.qty;
    state.bag['Mesh Produce Bag'] = (state.bag['Mesh Produce Bag'] || 0) + reward.bags;
    caveWrap.classList.remove('active');
    alert(`Cavern cleared! +£${reward.coins}, +${reward.cuts.qty}x ${reward.cuts.name}, +${reward.bags}x Mesh Bags`);
  }
});

document.getElementById('btn-cave').addEventListener('click', () => {
  caveWrap.classList.add('active');
  cave.start();
});
document.getElementById('btn-cave-exit').addEventListener('click', () => {
  cave.stop();
  caveWrap.classList.remove('active');
});

window.addEventListener('keydown', (e) => {
  const map = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  const k = e.key.toLowerCase();
  if (caveWrap.classList.contains('active')) {
    if (map[k]) { e.preventDefault(); cave.move(map[k]); }
    else if (k === 'b' || k === 'escape') { cave.stop(); caveWrap.classList.remove('active'); }
  }
});

world3d.addWater(24, 18, 12, 60, '/textures/water_normal.jpg');
world3d.loadProp('/models/fountain.glb', 30, 0, 31.5, 1.0);

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world3d.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
