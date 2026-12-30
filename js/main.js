/* ==========================================================================
   LEASIN9 — MAIN ORCHESTRATOR
   Synchronizes WebGL2 Raymarcher, Web Audio Synth, Specimens, HUD & Command Bar
   ========================================================================== */

import { SculptureEngine } from './shader.js';
import { SynestheticAudio } from './audio.js';
import { SpecimenStage } from './specimens.js';

const TOPO_NAMES = ['FERROFLUID', 'MÖBIUS TORUS', 'CRYSTAL LATTICE', 'HARMONIC WAVE'];
const SPECIMEN_META = [
  {
    title: 'SPECIMEN 01 // RELATIVISTIC ORBITAL',
    hint: '点击画布任意位置生成新的恒星引力源',
    stat: 'BODIES: 240 RK4'
  },
  {
    title: 'SPECIMEN 02 // CURL-NOISE VECTOR SILK',
    hint: '滑动指针牵引无散度旋度流体丝线',
    stat: 'FILAMENTS: 360'
  },
  {
    title: 'SPECIMEN 03 // 4D TESSERACT PROJECTION',
    hint: '移动指针在四维 XW / YW 超平面旋转超正方体',
    stat: '16 VERTS · 32 EDGES'
  },
  {
    title: 'SPECIMEN 04 // HARMONIC LISSAJOUS LATTICE',
    hint: '移动指针连续调制正交振子频率比 ωx : ωy',
    stat: 'PHASE INTERFERENCE'
  }
];

const THEMES = ['obsidian', 'titanium', 'ivory'];
const KEY_MAP = { a: 0, s: 1, d: 2, f: 3, g: 4, h: 5, j: 6, k: 7 };

// Initialize Core Engines
const glCanvas = document.getElementById('gl-stage');
const sculpture = new SculptureEngine(glCanvas);
const audio = new SynestheticAudio();

const specimenCanvas = document.getElementById('specimen-canvas');
const specimens = new SpecimenStage(specimenCanvas, {
  onInteract: () => {
    sculpture.triggerPulse(0.45);
    audio.playTick(740);
  }
});

// Toast Helper
const toastEl = document.getElementById('toast-banner');
let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
}

// ==========================================================================
// 1. Magnetic Reticle Cursor & Hero Drag/Compression Physics
// ==========================================================================
const cursorRing = document.getElementById('cursor-ring');
const cursorDot = document.getElementById('cursor-dot');
const ptr = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
const ringPos = { x: ptr.x, y: ptr.y };

window.addEventListener('pointermove', (e) => {
  ptr.x = e.clientX;
  ptr.y = e.clientY;
  cursorDot.style.transform = `translate3d(${ptr.x}px, ${ptr.y}px, 0)`;

  const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  sculpture.updatePointer(nx, ny);
});

document.querySelectorAll('[data-magnetic], .work-item, .harmonic-key').forEach((el) => {
  el.addEventListener('pointerenter', () => {
    cursorRing.classList.add('is-hovering');
    audio.playTick(1080);
  });
  el.addEventListener('pointerleave', () => {
    cursorRing.classList.remove('is-hovering');
    el.style.transform = '';
  });
});

// Hero Direct 3D Monolith Drag & Hold-to-Compress
const hitzone = document.getElementById('sculpture-hitzone');
const gestureHint = document.getElementById('gesture-hint-text');
let dragging = false;
let lastDrag = { x: 0, y: 0 };

hitzone.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastDrag = { x: e.clientX, y: e.clientY };
  sculpture.setCompressing(true);
  cursorRing.classList.add('is-compressing');
  gestureHint.textContent = '引力场坍缩中 · 移动指针旋转三维力场';
  audio.playTick(520);
});

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = (e.clientX - lastDrag.x) * 0.0065;
  const dy = (e.clientY - lastDrag.y) * 0.0065;
  lastDrag = { x: e.clientX, y: e.clientY };
  sculpture.addOrbitDelta(dx, dy);
});

window.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  sculpture.setCompressing(false);
  sculpture.triggerPulse(0.75);
  cursorRing.classList.remove('is-compressing');
  gestureHint.textContent = '拖拽背景扭曲流体 · 长按触发引力脉冲';
});

document.getElementById('hero-pulse-btn').addEventListener('click', () => {
  sculpture.triggerPulse(1.25);
  audio.playChordSwell();
  showToast('SINGULARITY WAVE DISPATCHED // 奇点引力波已释放');
});

// ==========================================================================
// 2. Topology Switchers & Real-Time Shader Faders
// ==========================================================================
const fieldReadout = document.getElementById('field-state-readout');
const topoButtons = document.querySelectorAll('.topo-chip');

function selectTopology(index, announce = false) {
  const idx = Number(index) || 0;
  sculpture.setTopology(idx);
  fieldReadout.textContent = TOPO_NAMES[idx];
  topoButtons.forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.topo) === idx);
  });
  audio.playTick(680 + idx * 120);
  if (announce) {
    showToast(`TOPOLOGY // ${TOPO_NAMES[idx]}`);
  }
}

topoButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectTopology(btn.dataset.topo, true));
});

// Precision Faders
const faderViscosity = document.getElementById('fader-viscosity');
const faderTwist = document.getElementById('fader-twist');
const faderDispersion = document.getElementById('fader-dispersion');
const faderSpeed = document.getElementById('fader-speed');

function syncFaderReadouts() {
  sculpture.state.viscosity = parseFloat(faderViscosity.value);
  sculpture.state.twist = parseFloat(faderTwist.value);
  sculpture.state.dispersion = parseFloat(faderDispersion.value);
  sculpture.state.speed = parseFloat(faderSpeed.value);

  document.getElementById('val-viscosity').textContent = sculpture.state.viscosity.toFixed(2);
  document.getElementById('val-twist').textContent = sculpture.state.twist.toFixed(2);
  document.getElementById('val-dispersion').textContent = sculpture.state.dispersion.toFixed(2);
  document.getElementById('val-speed').textContent = `${sculpture.state.speed.toFixed(2)}x`;

  document.getElementById('metric-curvature').textContent = `${sculpture.state.twist.toFixed(2)} rad`;
  document.getElementById('metric-ior').textContent = `${(1.25 + sculpture.state.dispersion * 0.52).toFixed(2)} IOR`;

  audio.modulateDrone(sculpture.state.dispersion);
}

[faderViscosity, faderTwist, faderDispersion, faderSpeed].forEach((input) => {
  input.addEventListener('input', syncFaderReadouts);
});

// Mutate Shader Uniforms
document.getElementById('shader-mutate-btn').addEventListener('click', () => {
  const nextTopo = (sculpture.state.activeTopo + 1) % 4;
  selectTopology(nextTopo);

  faderViscosity.value = (0.22 + Math.random() * 0.68).toFixed(2);
  faderTwist.value = (0.35 + Math.random() * 2.8).toFixed(2);
  faderDispersion.value = (0.25 + Math.random() * 0.9).toFixed(2);
  faderSpeed.value = (0.5 + Math.random() * 1.4).toFixed(2);
  syncFaderReadouts();
  sculpture.triggerPulse(1.0);
  showToast('PARAMETERS MUTATED // 形态矩阵已随机演化');
});

// Export High-Resolution PNG Wallpaper from GPU
document.getElementById('shader-capture-btn').addEventListener('click', () => {
  const dataUrl = sculpture.capturePNG();
  const link = document.createElement('a');
  link.download = `leasin9-sculpture-${Date.now()}.png`;
  link.href = dataUrl;
  link.click();
  showToast('FRAME CAPTURED // 已导出当前实时渲染帧');
});

// ==========================================================================
// 3. Surface Polarity (Obsidian / Titanium / Ivory Light Mode)
// ==========================================================================
let currentThemeIdx = 0;
const themeLabel = document.getElementById('theme-label');
const swatchBtns = document.querySelectorAll('.swatch-btn');

function applyTheme(themeName) {
  const idx = THEMES.indexOf(themeName);
  currentThemeIdx = idx >= 0 ? idx : 0;
  const active = THEMES[currentThemeIdx];

  document.documentElement.setAttribute('data-theme', active);
  themeLabel.textContent = active.toUpperCase();
  sculpture.setTheme(active);
  specimens.setTheme(active);

  swatchBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.themeChoice === active);
  });
  audio.playTick(860);
}

document.getElementById('theme-cycle-btn').addEventListener('click', () => {
  const next = THEMES[(currentThemeIdx + 1) % THEMES.length];
  applyTheme(next);
  showToast(`MATERIAL POLARITY // ${next.toUpperCase()}`);
});

swatchBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.themeChoice);
    showToast(`MATERIAL POLARITY // ${btn.dataset.themeChoice.toUpperCase()}`);
  });
});

// ==========================================================================
// 4. Computational Archive & Live Specimen Switcher
// ==========================================================================
const workItems = document.querySelectorAll('.work-item');

function selectSpecimen(index) {
  const idx = Number(index) || 0;
  workItems.forEach((item) => {
    item.classList.toggle('is-selected', Number(item.dataset.specimen) === idx);
  });

  specimens.setMode(idx);
  selectTopology(idx);

  const meta = SPECIMEN_META[idx];
  document.getElementById('specimen-title-readout').textContent = meta.title;
  document.getElementById('specimen-instruction').textContent = meta.hint;
  document.getElementById('specimen-telemetry').textContent = meta.stat;
}

workItems.forEach((item) => {
  item.addEventListener('click', () => selectSpecimen(item.dataset.specimen));
});

document.getElementById('specimen-reset-btn').addEventListener('click', () => {
  specimens.reset();
  sculpture.triggerPulse(0.6);
  showToast('FIELD RESET // 物理模拟场已重置');
});

// ==========================================================================
// 5. Audio Toggle & Harmonic Continuum Polyphonic Synth
// ==========================================================================
const audioBtn = document.getElementById('audio-toggle-btn');
const audioText = document.getElementById('audio-state-text');

function updateAudioUI(isOn) {
  audioBtn.setAttribute('aria-pressed', String(isOn));
  audioText.textContent = isOn ? 'SOUND ON' : 'SOUND OFF';
}

audioBtn.addEventListener('click', async () => {
  const state = await audio.toggle();
  updateAudioUI(state);
  sculpture.triggerPulse(0.75);
  showToast(state ? 'SPATIAL SYNTHESIS ACTIVE // 生成式声学已开启' : 'AUDIO MUTED // 声学引擎已静音');
});

const harmonicKeys = document.querySelectorAll('.harmonic-key');
let pointerGlidingKeys = false;

async function triggerHarmonicKey(index) {
  const btn = harmonicKeys[index];
  if (!btn) return;
  const freq = parseFloat(btn.dataset.freq);

  btn.classList.add('is-triggered');
  setTimeout(() => btn.classList.remove('is-triggered'), 240);

  await audio.playHarmonicNote(freq, 0.2);
  updateAudioUI(true);
  sculpture.triggerPulse(0.55 + index * 0.06);
}

harmonicKeys.forEach((btn, idx) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerGlidingKeys = true;
    triggerHarmonicKey(idx);
  });
  btn.addEventListener('pointerenter', () => {
    if (pointerGlidingKeys) triggerHarmonicKey(idx);
  });
});

window.addEventListener('pointerup', () => {
  pointerGlidingKeys = false;
});

// Generative Arpeggiator Pulse
const arpBtn = document.getElementById('arp-toggle-btn');
let arpInterval = null;
const ARP_PATTERN = [0, 2, 3, 5, 7, 5, 4, 3];
let arpStep = 0;

function toggleArpeggiator(force) {
  const next = typeof force === 'boolean' ? force : !arpInterval;
  if (next && !arpInterval) {
    arpBtn.setAttribute('aria-pressed', 'true');
    triggerHarmonicKey(ARP_PATTERN[0]);
    arpStep = 1;
    arpInterval = setInterval(() => {
      triggerHarmonicKey(ARP_PATTERN[arpStep % ARP_PATTERN.length]);
      arpStep++;
    }, 340);
    showToast('AUTO ARPEGGIATOR // 五声谐波律动已启动');
  } else if (!next && arpInterval) {
    clearInterval(arpInterval);
    arpInterval = null;
    arpBtn.setAttribute('aria-pressed', 'false');
    showToast('ARPEGGIATOR STOPPED // 自动琶音已停止');
  }
}

arpBtn.addEventListener('click', () => toggleArpeggiator());

// ==========================================================================
// 6. Command Palette Matrix (⌘K / Ctrl+K)
// ==========================================================================
const cmdModal = document.getElementById('cmd-modal');
const cmdInput = document.getElementById('cmd-search-input');
const cmdList = document.getElementById('cmd-options-list');

const COMMANDS = [
  { label: '切换形态 -> 01 · 液态磁流体 (Ferrofluid)', cat: 'TOPOLOGY', run: () => selectTopology(0, true) },
  { label: '切换形态 -> 02 · 莫比乌斯扭转环 (Möbius Torus)', cat: 'TOPOLOGY', run: () => selectTopology(1, true) },
  { label: '切换形态 -> 03 · 晶格八面体 (Crystal Lattice)', cat: 'TOPOLOGY', run: () => selectTopology(2, true) },
  { label: '切换形态 -> 04 · 谐波驻波奇点 (Harmonic Wave)', cat: 'TOPOLOGY', run: () => selectTopology(3, true) },
  { label: '材质极性 -> 黑曜流金 (Obsidian & Champagne)', cat: 'MATERIAL', run: () => applyTheme('obsidian') },
  { label: '材质极性 -> 冷锻钛银 (Brushed Titanium)', cat: 'MATERIAL', run: () => applyTheme('titanium') },
  { label: '材质极性 -> 羊皮纸白 (Editorial Alabaster)', cat: 'MATERIAL', run: () => applyTheme('ivory') },
  { label: '切换空间生成式声学引擎 (Toggle Web Audio)', cat: 'AUDIO', run: () => audioBtn.click() },
  { label: '启动 / 停止五声自动琶音律动 (Auto Arpeggiator)', cat: 'AUDIO', run: () => toggleArpeggiator() },
  { label: '随机演化 GPU 着色器参数矩阵 (Mutate Uniforms)', cat: 'SHADER', run: () => document.getElementById('shader-mutate-btn').click() },
  { label: '捕获并下载当前 GPU 雕塑帧 (Export PNG)', cat: 'EXPORT', run: () => document.getElementById('shader-capture-btn').click() }
];

function renderCommands(filter = '') {
  const q = filter.trim().toLowerCase();
  cmdList.innerHTML = '';
  const matches = COMMANDS.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q)
  );

  matches.forEach((cmd, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cmd-option${idx === 0 ? ' is-focused' : ''}`;
    btn.innerHTML = `<span>${cmd.label}</span><span class="cmd-option__cat">${cmd.cat}</span>`;
    btn.addEventListener('click', () => {
      closeCommandModal();
      cmd.run();
    });
    cmdList.appendChild(btn);
  });
}

function openCommandModal() {
  cmdModal.classList.add('is-open');
  cmdInput.value = '';
  renderCommands('');
  setTimeout(() => cmdInput.focus(), 40);
}

function closeCommandModal() {
  cmdModal.classList.remove('is-open');
}

document.getElementById('cmd-open-btn').addEventListener('click', openCommandModal);
cmdModal.addEventListener('click', (e) => {
  if (e.target === cmdModal) closeCommandModal();
});
cmdInput.addEventListener('input', () => renderCommands(cmdInput.value));

// Global Keyboard Shortcuts (⌘K, ESC, A–K Synth Keys)
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (cmdModal.classList.contains('is-open')) closeCommandModal();
    else openCommandModal();
    return;
  }

  if (e.key === 'Escape' && cmdModal.classList.contains('is-open')) {
    closeCommandModal();
    return;
  }

  if (cmdModal.classList.contains('is-open')) {
    if (e.key === 'Enter') {
      const first = cmdList.querySelector('.cmd-option');
      if (first) first.click();
    }
    return;
  }

  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const k = e.key.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(KEY_MAP, k) && !e.repeat) {
    triggerHarmonicKey(KEY_MAP[k]);
  }
});

// ==========================================================================
// 7. Live Telemetry Clock, Scroll Velocity & Dual Oscilloscopes
// ==========================================================================
const clockEl = document.getElementById('clock-readout');
const fpsEl = document.getElementById('fps-readout');
const miniWaveCanvas = document.getElementById('audio-wave-canvas');
const miniCtx = miniWaveCanvas.getContext('2d');
const scopeCanvas = document.getElementById('continuum-scope');
const scopeCtx = scopeCanvas.getContext('2d');
const heroTitle = document.getElementById('kinetic-hero-title');

function updateClock() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Hong_Kong',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  clockEl.textContent = fmt.format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

let lastScrollY = window.scrollY;
let scrollSkew = 0;

window.addEventListener('scroll', () => {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  sculpture.setScroll(window.scrollY / maxScroll);

  const delta = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  scrollSkew = Math.max(-4.5, Math.min(4.5, delta * 0.08));
}, { passive: true });

function drawOscilloscopes(now) {
  const wave = audio.getWaveform();
  const isIvory = THEMES[currentThemeIdx] === 'ivory';
  const strokeMain = isIvory ? 'rgba(28, 24, 20, 0.85)' : 'rgba(222, 179, 104, 0.9)';
  const strokeGrid = isIvory ? 'rgba(28, 24, 20, 0.09)' : 'rgba(242, 234, 218, 0.08)';

  // Header mini wave
  miniCtx.clearRect(0, 0, miniWaveCanvas.width, miniWaveCanvas.height);
  miniCtx.beginPath();
  for (let x = 0; x < miniWaveCanvas.width; x++) {
    const u = x / miniWaveCanvas.width;
    let y = miniWaveCanvas.height * 0.5;
    if (wave) {
      const idx = Math.floor(u * wave.length);
      y = ((wave[idx] - 128) / 128) * (miniWaveCanvas.height * 0.42) + miniWaveCanvas.height * 0.5;
    } else {
      y += Math.sin(u * Math.PI * 3 + now * 0.003) * 2.2;
    }
    if (x === 0) miniCtx.moveTo(x, y);
    else miniCtx.lineTo(x, y);
  }
  miniCtx.strokeStyle = 'currentColor';
  miniCtx.lineWidth = 1.4;
  miniCtx.stroke();

  // Large Harmonic Continuum Scope
  const sw = scopeCanvas.width;
  const sh = scopeCanvas.height;
  scopeCtx.clearRect(0, 0, sw, sh);

  // Center hairline
  scopeCtx.beginPath();
  scopeCtx.moveTo(0, sh * 0.5);
  scopeCtx.lineTo(sw, sh * 0.5);
  scopeCtx.strokeStyle = strokeGrid;
  scopeCtx.lineWidth = 1;
  scopeCtx.stroke();

  scopeCtx.beginPath();
  const pulseAmp = sculpture.state.pulse;
  for (let x = 0; x < sw; x += 2) {
    const u = x / sw;
    const envelope = Math.sin(u * Math.PI);
    let offset = 0;
    if (wave) {
      const idx = Math.floor(u * wave.length);
      offset = ((wave[idx] - 128) / 128) * sh * 0.42;
    } else {
      offset =
        (Math.sin(u * 18 + now * 0.0035) * 0.5 +
          Math.sin(u * 31 - now * 0.0022) * 0.35) *
        (8 + pulseAmp * 34) *
        envelope;
    }
    const y = sh * 0.5 + offset;
    if (x === 0) scopeCtx.moveTo(x, y);
    else scopeCtx.lineTo(x, y);
  }
  scopeCtx.strokeStyle = strokeMain;
  scopeCtx.lineWidth = 1.8;
  scopeCtx.stroke();
}

// Master 60fps Animation Loop
let prevFrame = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - prevFrame) / 1000);
  prevFrame = now;

  // Smooth spring reticle cursor
  ringPos.x += (ptr.x - ringPos.x) * 0.22;
  ringPos.y += (ptr.y - ringPos.y) * 0.22;
  cursorRing.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;

  // Subtle kinetic scroll velocity decay on hero headline
  scrollSkew *= 0.88;
  if (Math.abs(scrollSkew) > 0.02) {
    heroTitle.style.transform = `skewY(${scrollSkew.toFixed(2)}deg)`;
  }

  sculpture.render(now);
  specimens.render(dt);
  drawOscilloscopes(now);

  fpsEl.textContent = `${sculpture.fps} FPS`;
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
