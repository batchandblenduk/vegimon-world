// Ported from batch-and-blend-vegimon-world-v28.html
export class CaveMinigame {
  constructor({ canvas, hudEl, onSfx, onExit, onComplete }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hudEl = hudEl;
    this.onSfx = onSfx || (() => {});
    this.onExit = onExit || (() => {});
    this.onComplete = onComplete || (() => {});
    this.state = null;
    this.timerId = null;
  }

  start() {
    this.stop();
    const W = 17, H = 11, TS = 32;
    this.canvas.width = W * TS;
    this.canvas.height = H * TS;

    const grid = Array.from({ length: H }, (_, y) =>
      Array.from({ length: W }, (_, x) => {
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) return 1;
        if ((x === 4 || x === 12) && y >= 2 && y <= 7 && y !== 4) return 1;
        if (x >= 6 && x <= 10 && y === 5 && x !== 8) return 1;
        return 0;
      })
    );

    const gems = [
      { x: 2, y: 2 }, { x: 14, y: 2 }, { x: 8, y: 2 },
      { x: 2, y: 8 }, { x: 14, y: 8 }
    ].map((g) => ({ ...g, got: false }));

    const bats = [
      { x: 5, y: 3, dx: 0, dy: 1 },
      { x: 11, y: 7, dx: 0, dy: -1 },
      { x: 8, y: 8, dx: 1, dy: 0 }
    ];

    this.state = { grid, W, H, TS, px: 8, py: 9, gems, bats, got: 0, torch: 100, tick: 0 };
    this.draw();

    this.timerId = setInterval(() => {
      if (!this.state) return;
      const s = this.state;
      s.tick++;
      s.torch = Math.max(0, s.torch - 0.55);

      if (s.tick % 4 === 0) {
        s.bats.forEach((b) => {
          const nx = b.x + b.dx, ny = b.y + b.dy;
          if (ny < 1 || ny >= H - 1 || nx < 1 || nx >= W - 1 || s.grid[ny][nx] === 1) {
            b.dx = -b.dx;
            b.dy = -b.dy;
          } else {
            b.x = nx;
            b.y = ny;
          }
          if (b.x === s.px && b.y === s.py) {
            this.onSfx('hit');
            s.torch = Math.max(0, s.torch - 12);
          }
        });
      }

      if (s.torch <= 0) {
        this.stop();
        this.onExit('timeout');
        return;
      }
      this.draw();
    }, 180);
  }

  move(dir) {
    if (!this.state) return;
    const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    if (!delta) return;

    const s = this.state;
    const nx = s.px + delta[0], ny = s.py + delta[1];
    if (ny < 0 || ny >= s.H || nx < 0 || nx >= s.W || s.grid[ny][nx] === 1) return;

    s.px = nx;
    s.py = ny;
    this.onSfx('step');

    s.gems.forEach((g) => {
      if (!g.got && g.x === nx && g.y === ny) {
        g.got = true;
        s.got++;
        this.onSfx('catch');
        s.torch = Math.min(100, s.torch + 18);
      }
    });

    if (s.got >= 5) {
      this.stop();
      this.onComplete({
        coins: 120,
        cuts: { name: 'Crushed Garlic', qty: 3 },
        bags: 2
      });
      return;
    }
    this.draw();
  }

  draw() {
    if (!this.state) return;
    const g = this.ctx;
    const { W, H, TS, grid, px, py, gems, bats, torch, got } = this.state;

    if (this.hudEl) {
      this.hudEl.textContent = `GEMS: ${got}/5 · TORCH: ${Math.round(torch)}%`;
    }

    g.fillStyle = '#0e1411';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        g.fillStyle = grid[y][x] === 1 ? '#363b38' : '#1b2420';
        g.fillRect(x * TS, y * TS, TS, TS);
        if (grid[y][x] === 1) {
          g.fillStyle = '#4a524d';
          g.fillRect(x * TS + 2, y * TS + 2, TS - 4, TS - 8);
        }
      }
    }

    gems.forEach((gm) => {
      if (gm.got) return;
      g.fillStyle = '#48cae4';
      g.beginPath();
      g.arc(gm.x * TS + TS / 2, gm.y * TS + TS / 2, 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(gm.x * TS + TS / 2 - 3, gm.y * TS + TS / 2 - 5, 3, 3);
    });

    bats.forEach((b) => {
      g.fillStyle = '#e63946';
      g.beginPath();
      g.arc(b.x * TS + TS / 2, b.y * TS + TS / 2, 8, 0, Math.PI * 2);
      g.fill();
    });

    g.fillStyle = '#f5b841';
    g.beginPath();
    g.arc(px * TS + TS / 2, py * TS + TS / 2, 10, 0, Math.PI * 2);
    g.fill();

    const rad = Math.max(70, (torch / 100) * 195);
    const grad = g.createRadialGradient(
      px * TS + TS / 2, py * TS + TS / 2, 24,
      px * TS + TS / 2, py * TS + TS / 2, rad
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(5,8,6,0.92)');
    g.fillStyle = grad;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.state = null;
  }
}
