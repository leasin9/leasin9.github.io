/* ==========================================================================
   LEASIN9 — INTERACTIVE MATHEMATICAL & PHYSICAL SPECIMENS
   01: Relativistic Orbital N-Body
   02: Divergence-Free Curl-Noise Silk
   03: 4D Hypercube (Tesseract) Stereographic Projection
   04: Phase-Locked Harmonic Lissajous Lattice
   ========================================================================== */

export class SpecimenStage {
  constructor(canvas, metaCallbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = metaCallbacks;
    this.mode = 0;
    this.theme = 'obsidian';
    this.time = 0;

    this.pointer = { x: 0.5, y: 0.5, active: false };
    this.stars = [];
    this.particles = [];
    this.silk = [];

    this._bindEvents();
    this.resize();
    this.setMode(0);
    window.addEventListener('resize', () => this.resize());
  }

  _bindEvents() {
    const updatePtr = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      this.pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      this.pointer.active = true;
    };

    this.canvas.addEventListener('pointermove', updatePtr);
    this.canvas.addEventListener('pointerleave', () => {
      this.pointer.active = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      updatePtr(e);
      if (this.mode === 0) {
        // Spawn a new gravitational attractor star
        if (this.stars.length >= 5) this.stars.shift();
        this.stars.push({
          x: this.pointer.x * this.width,
          y: this.pointer.y * this.height,
          mass: 1150 + Math.random() * 600
        });
      } else if (this.mode === 1) {
        this._initSilk();
      }
      if (this.callbacks.onInteract) this.callbacks.onInteract(this.mode);
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, Math.floor(rect.width));
    this.height = Math.max(240, Math.floor(rect.height));
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.reset();
  }

  setTheme(theme) {
    this.theme = theme;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  setMode(index) {
    this.mode = index;
    this.reset();
  }

  reset() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    if (this.mode === 0) this._initOrbitals();
    if (this.mode === 1) this._initSilk();
  }

  _palette() {
    if (this.theme === 'ivory') {
      return {
        fade: 'rgba(240, 235, 226, 0.16)',
        solidBg: '#f0ebe2',
        primary: 'rgba(32, 28, 24, 0.82)',
        accent: 'rgba(176, 96, 36, 0.88)',
        subtle: 'rgba(32, 28, 24, 0.18)'
      };
    }
    if (this.theme === 'titanium') {
      return {
        fade: 'rgba(14, 17, 21, 0.16)',
        solidBg: '#0e1115',
        primary: 'rgba(214, 228, 236, 0.85)',
        accent: 'rgba(156, 198, 214, 0.9)',
        subtle: 'rgba(214, 228, 236, 0.16)'
      };
    }
    return {
      fade: 'rgba(11, 12, 15, 0.16)',
      solidBg: '#0b0c0f',
      primary: 'rgba(242, 234, 218, 0.85)',
      accent: 'rgba(222, 179, 104, 0.92)',
      subtle: 'rgba(222, 179, 104, 0.18)'
    };
  }

  _initOrbitals() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    this.stars = [{ x: cx, y: cy, mass: 2200 }];
    this.particles = [];
    for (let i = 0; i < 240; i++) {
      const r = 34 + Math.random() * (Math.min(this.width, this.height) * 0.4);
      const a = Math.random() * Math.PI * 2;
      const v = Math.sqrt(2200 / r) * (0.85 + Math.random() * 0.3);
      this.particles.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        vx: -Math.sin(a) * v,
        vy: Math.cos(a) * v,
        warm: i % 4 === 0
      });
    }
  }

  _initSilk() {
    this.silk = [];
    for (let i = 0; i < 360; i++) {
      this.silk.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: 0.7 + Math.random() * 1.1,
        warm: i % 3 === 0
      });
    }
  }

  render(dt) {
    this.time += dt;
    if (this.mode === 0) this._drawOrbitals();
    else if (this.mode === 1) this._drawSilk();
    else if (this.mode === 2) this._drawTesseract();
    else if (this.mode === 3) this._drawLissajous();
  }

  _drawOrbitals() {
    const ctx = this.ctx;
    const pal = this._palette();
    ctx.fillStyle = pal.fade;
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw mass attractors
    for (const s of this.stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.accent;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
      ctx.strokeStyle = pal.subtle;
      ctx.stroke();
    }

    const px = this.pointer.x * this.width;
    const py = this.pointer.y * this.height;

    for (const p of this.particles) {
      const ox = p.x;
      const oy = p.y;
      let ax = 0;
      let ay = 0;

      for (const s of this.stars) {
        const dx = s.x - p.x;
        const dy = s.y - p.y;
        const distSq = dx * dx + dy * dy + 140;
        const f = s.mass / (distSq * Math.sqrt(distSq));
        ax += dx * f;
        ay += dy * f;
      }

      if (this.pointer.active) {
        const dx = px - p.x;
        const dy = py - p.y;
        const distSq = dx * dx + dy * dy + 220;
        const f = 950 / (distSq * Math.sqrt(distSq));
        ax += dx * f;
        ay += dy * f;
      }

      p.vx = (p.vx + ax) * 0.999;
      p.vy = (p.vy + ay) * 0.999;
      p.x += p.vx * 0.32;
      p.y += p.vy * 0.32;

      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = p.warm ? pal.accent : pal.primary;
      ctx.lineWidth = p.warm ? 1.25 : 0.85;
      ctx.stroke();
    }
  }

  _drawSilk() {
    const ctx = this.ctx;
    const pal = this._palette();
    ctx.fillStyle = pal.fade;
    ctx.fillRect(0, 0, this.width, this.height);

    const t = this.time * 0.45;
    const px = this.pointer.x * this.width;
    const py = this.pointer.y * this.height;

    for (const p of this.silk) {
      const ox = p.x;
      const oy = p.y;
      const nx = p.x * 0.0065;
      const ny = p.y * 0.0065;

      // Analytic curl-like swirl field
      let angle =
        Math.sin(nx * 2.1 + t) * Math.cos(ny * 2.1 - t * 0.8) * Math.PI * 2.0 +
        Math.cos((nx + ny) * 1.4 + t * 0.5) * 1.4;

      if (this.pointer.active) {
        const dx = p.x - px;
        const dy = p.y - py;
        const d = Math.hypot(dx, dy);
        if (d < 140) {
          angle += Math.atan2(dy, dx) + Math.PI * 0.55;
        }
      }

      p.x += Math.cos(angle) * p.speed * 1.5;
      p.y += Math.sin(angle) * p.speed * 1.5;

      if (p.x < 0 || p.x > this.width || p.y < 0 || p.y > this.height) {
        p.x = Math.random() * this.width;
        p.y = Math.random() * this.height;
        continue;
      }

      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = p.warm ? pal.accent : pal.subtle;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
  }

  _drawTesseract() {
    const ctx = this.ctx;
    const pal = this._palette();
    ctx.fillStyle = pal.solidBg;
    ctx.fillRect(0, 0, this.width, this.height);

    // 16 vertices of a 4D hypercube (-1, +1)^4
    const verts = [];
    for (let i = 0; i < 16; i++) {
      verts.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1
      ]);
    }

    const axw = this.time * 0.65 + (this.pointer.x - 0.5) * 2.4;
    const ayw = this.time * 0.42 + (this.pointer.y - 0.5) * 2.4;
    const axz = this.time * 0.31;

    const scale = Math.min(this.width, this.height) * 0.3;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;

    const projected = verts.map(([x, y, z, w]) => {
      // Rotate in XW hyperplane
      let x1 = x * Math.cos(axw) - w * Math.sin(axw);
      let w1 = x * Math.sin(axw) + w * Math.cos(axw);
      // Rotate in YW hyperplane
      let y1 = y * Math.cos(ayw) - w1 * Math.sin(ayw);
      let w2 = y * Math.sin(ayw) + w1 * Math.cos(ayw);
      // Rotate in XZ 3D plane
      let x2 = x1 * Math.cos(axz) - z * Math.sin(axz);
      let z2 = x1 * Math.sin(axz) + z * Math.cos(axz);

      // 4D -> 3D stereographic factor
      const wFactor = 1 / (2.5 - w2 * 0.65);
      const x3 = x2 * wFactor;
      const y3 = y1 * wFactor;
      const z3 = z2 * wFactor;

      // 3D -> 2D perspective
      const zFactor = 1 / (2.4 - z3 * 0.55);
      return {
        px: cx + x3 * zFactor * scale * 2.1,
        py: cy + y3 * zFactor * scale * 2.1,
        depth: w2
      };
    });

    // Draw 32 hyper-edges (vertices differing by 1 bit)
    for (let i = 0; i < 16; i++) {
      for (let bit = 0; bit < 4; bit++) {
        const j = i ^ (1 << bit);
        if (i < j) {
          const a = projected[i];
          const b = projected[j];
          ctx.beginPath();
          ctx.moveTo(a.px, a.py);
          ctx.lineTo(b.px, b.py);
          ctx.strokeStyle = bit === 3 ? pal.accent : pal.primary;
          ctx.lineWidth = bit === 3 ? 1.35 : 0.9;
          ctx.stroke();
        }
      }
    }

    for (const v of projected) {
      ctx.beginPath();
      ctx.arc(v.px, v.py, v.depth > 0 ? 3.2 : 2.0, 0, Math.PI * 2);
      ctx.fillStyle = v.depth > 0 ? pal.accent : pal.primary;
      ctx.fill();
    }
  }

  _drawLissajous() {
    const ctx = this.ctx;
    const pal = this._palette();
    ctx.fillStyle = pal.solidBg;
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const rx = this.width * 0.36;
    const ry = this.height * 0.36;

    const fx = 3 + (this.pointer.active ? (this.pointer.x - 0.5) * 2.0 : Math.sin(this.time * 0.2) * 0.5);
    const fy = 4 + (this.pointer.active ? (this.pointer.y - 0.5) * 2.0 : Math.cos(this.time * 0.17) * 0.5);

    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      const phase = this.time * 0.7 + layer * 0.42;
      const steps = 460;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2 * 2;
        const damp = 1 - layer * 0.14;
        const x = cx + Math.sin(u * fx + phase) * rx * damp;
        const y = cy + Math.sin(u * fy + layer * 0.6) * ry * damp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = layer === 0 ? pal.accent : layer === 1 ? pal.primary : pal.subtle;
      ctx.lineWidth = layer === 0 ? 1.5 : 0.9;
      ctx.stroke();
    }
  }
}
