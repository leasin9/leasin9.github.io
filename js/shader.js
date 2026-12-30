/* ==========================================================================
   LEASIN9 — REAL-TIME WEBGL2 SDF RAYMARCHING ENGINE
   64-Step Signed Distance Field Morphogenesis + Fresnel Thin-Film Dispersion
   With Graceful 2D Caustic Fallback for Software Environments
   ========================================================================== */

const VERTEX_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;      // Normalized [-1, 1]
uniform vec2 u_orbit;        // Dragged rotation angles
uniform vec4 u_weights;      // Smooth topology blend weights (0..3)
uniform float u_viscosity;   // Smooth union k
uniform float u_twist;       // Spatial torsion
uniform float u_dispersion;  // Thin-film iridescence intensity
uniform float u_pulse;       // Acoustic / click shockwave [0..1]
uniform float u_compress;    // Hold-to-compress gravity [0..1]
uniform float u_scroll;      // Normalized scroll depth
uniform int u_theme;         // 0 = obsidian, 1 = titanium, 2 = ivory

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Polynomial Smooth Minimum (Inigo Quilez)
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  float m = p.x + p.y + p.z - s;
  vec3 q;
  if (3.0 * p.x < m) q = p.xyz;
  else if (3.0 * p.y < m) q = p.yzx;
  else if (3.0 * p.z < m) q = p.zxy;
  else return m * 0.57735027;
  float k = clamp(0.5 * (q.z - q.y + s), 0.0, s);
  return length(vec3(q.x, q.y - s + k, q.z - k));
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdBoxFrame(vec3 p, vec3 b, float e) {
  p = abs(p) - b;
  vec3 q = abs(p + e) - e;
  return min(min(
      length(max(vec3(p.x, q.y, q.z), 0.0)) + min(max(p.x, max(q.y, q.z)), 0.0),
      length(max(vec3(q.x, p.y, q.z), 0.0)) + min(max(q.x, max(p.y, q.z)), 0.0)),
      length(max(vec3(q.x, q.y, p.z), 0.0)) + min(max(q.x, max(q.y, p.z)), 0.0));
}

// Master Signed Distance Field combining 4 sculptural topologies
float mapScene(vec3 p) {
  // Subtle scroll offset & orbit rotation
  p.yz *= rot(u_orbit.y + u_scroll * 0.55);
  p.xz *= rot(u_orbit.x + u_time * 0.16);

  // Singularity compression towards origin
  float compScale = 1.0 - 0.26 * u_compress;
  vec3 q = p / compScale;

  // Spatial torsion twist
  float twistAmt = u_twist * 0.42;
  vec3 qt = q;
  qt.xz *= rot(qt.y * twistAmt);

  // Acoustic / interactive shockwave displacement
  float waveRipple = sin(length(q) * 9.0 - u_time * 6.0) * 0.055 * u_pulse;

  // Pointer attractor sphere in 3D space
  vec3 ptrPos = vec3(u_pointer.x * 1.35, u_pointer.y * 0.95, 0.45);
  float dPointer = length(q - ptrPos) - (0.34 + 0.12 * u_pulse);

  // --- Topology 0: Ferrofluid Liquid Metaballs ---
  float d0 = length(qt) - 0.88;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float ang = u_time * (0.55 + fi * 0.14) + fi * 1.5708;
    vec3 orb = vec3(
      cos(ang) * (0.82 - 0.35 * u_compress),
      sin(ang * 1.3 + fi) * 0.56,
      sin(ang) * (0.82 - 0.35 * u_compress)
    );
    float r = 0.36 + 0.08 * sin(u_time + fi * 2.0);
    d0 = smin(d0, length(q - orb) - r, u_viscosity);
  }
  // Organic surface gyroid micro-undulation
  d0 += 0.045 * sin(qt.x * 3.8 + u_time) * cos(qt.y * 3.8 - u_time * 0.7) * sin(qt.z * 3.8);

  // --- Topology 1: Möbius Twisted Double Torus ---
  vec3 pt = qt;
  pt.xy *= rot(u_time * 0.25);
  float t1 = sdTorus(pt, vec2(1.02, 0.26));
  vec3 pt2 = pt;
  pt2.yz *= rot(1.5708 + 0.35 * sin(u_time * 0.4));
  float t2 = sdTorus(pt2, vec2(0.78, 0.20));
  float d1 = smin(t1, t2, u_viscosity * 0.75);

  // --- Topology 2: Crystalline Octahedron & Precision Frame ---
  vec3 pc = qt;
  pc.xz *= rot(0.35);
  float oct = sdOctahedron(pc, 1.18) - 0.04;
  float frame = sdBoxFrame(pc, vec3(0.92), 0.075);
  float core = length(pc) - 0.52;
  float d2 = smin(min(oct * 0.7 + frame * 0.3, frame), core, u_viscosity * 0.45);

  // --- Topology 3: Harmonic Standing Wave Shell ---
  float rad = length(qt);
  float harmonic = cos(qt.x * 3.4) * cos(qt.y * 3.4) * cos(qt.z * 3.4);
  float shell = abs(rad - 1.05) - 0.16;
  float d3 = smin(shell + harmonic * 0.22, rad - 0.62, u_viscosity * 0.6);

  // Blend active topologies seamlessly
  float d =
      d0 * u_weights.x +
      d1 * u_weights.y +
      d2 * u_weights.z +
      d3 * u_weights.w;

  // Fuse with interactive cursor gravity droplet
  d = smin(d, dPointer, u_viscosity * 0.85);

  return (d + waveRipple) * compScale;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.02 + 0.11 * float(i) / 4.0;
    float d = mapScene(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.4 * occ, 0.0, 1.0);
}

// Warm Metallic Thin-Film Interference (Strictly Warm Champagne / Titanium / Copper — Zero Purple!)
vec3 thinFilmSpectrum(float cosTheta, int theme) {
  float phase = (1.0 - cosTheta) * 5.2 + u_pulse * 1.4;
  if (theme == 1) {
    // Brushed Titanium: Platinum, Ice Steel, Warm Silver
    return 0.55 + 0.42 * cos(phase + vec3(0.1, 0.45, 0.75));
  } else if (theme == 2) {
    // Editorial Ivory: Burnished Bronze, Warm Amber, Porcelain Gold
    return 0.48 + 0.38 * cos(phase + vec3(0.0, 0.65, 1.55));
  }
  // Obsidian Default: Liquid Champagne Gold, Smoked Amber, Platinum
  return 0.58 + 0.40 * cos(phase + vec3(0.0, 0.52, 1.38));
}

// ACES Filmic Tone Mapping
vec3 aces(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Asymmetric golden-ratio camera framing: positions sculpture right-of-center
  vec3 ro = vec3(-0.56, 0.03, 4.10);
  vec3 ta = vec3(-0.28, 0.0, 0.0);
  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = normalize(cross(uu, ww));
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.68 * ww);

  // Background studio ambience
  vec3 bgDark = vec3(0.026, 0.029, 0.036);
  vec3 bgMid  = vec3(0.064, 0.058, 0.052);
  if (u_theme == 1) {
    bgDark = vec3(0.030, 0.036, 0.044);
    bgMid  = vec3(0.064, 0.078, 0.092);
  } else if (u_theme == 2) {
    bgDark = vec3(0.90, 0.88, 0.84);
    bgMid  = vec3(0.955, 0.94, 0.91);
  }

  float radialGlow = exp(-length(uv - vec2(0.22, 0.02)) * 1.45);
  vec3 col = mix(bgDark, bgMid, radialGlow);

  // 56-Step Sphere Tracing
  float t = 0.0;
  float tMax = 7.8;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    vec3 p = ro + rd * t;
    float d = mapScene(p);
    if (d < 0.0018) {
      hit = true;
      break;
    }
    if (t > tMax) break;
    t += d * 0.86;
  }

  if (hit) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcNormal(pos);
    vec3 viewDir = -rd;
    float NoV = clamp(dot(nor, viewDir), 0.0, 1.0);
    float ao = calcAO(pos, nor);

    // Studio Three-Point Lighting
    vec3 keyDir  = normalize(vec3(1.5, 1.9, 1.4));
    vec3 rimDir  = normalize(vec3(-1.7, 0.8, -1.0));
    vec3 fillDir = normalize(vec3(0.0, -1.4, 0.8));

    float keyDiff  = max(dot(nor, keyDir), 0.0);
    float rimDiff  = max(dot(nor, rimDir), 0.0);
    float fillDiff = max(dot(nor, fillDir), 0.0);

    vec3 H = normalize(keyDir + viewDir);
    float spec = pow(max(dot(nor, H), 0.0), 84.0);
    float broadSpec = pow(max(dot(nor, H), 0.0), 16.0);

    // Fresnel Schlick + Thin-Film Dispersion
    float fresnel = pow(1.0 - NoV, 3.4);
    vec3 film = thinFilmSpectrum(NoV, u_theme);

    // Base metallic albedo
    vec3 baseMetal = vec3(0.095, 0.090, 0.085);
    vec3 keyTint   = vec3(0.98, 0.85, 0.64);
    vec3 rimTint   = vec3(0.88, 0.58, 0.34);

    if (u_theme == 1) {
      baseMetal = vec3(0.09, 0.105, 0.12);
      keyTint   = vec3(0.88, 0.94, 1.0);
      rimTint   = vec3(0.86, 0.74, 0.56);
    } else if (u_theme == 2) {
      baseMetal = vec3(0.38, 0.34, 0.30);
      keyTint   = vec3(1.0, 0.96, 0.88);
      rimTint   = vec3(0.82, 0.52, 0.28);
    }

    // Analytic Studio Environment Reflection Approximation
    vec3 refl = reflect(rd, nor);
    float studioStrip = smoothstep(0.32, 0.90, refl.y * 0.6 + refl.x * 0.4);
    float horizonBand = exp(-abs(refl.y) * 5.2);

    vec3 surf = baseMetal * (0.26 + 0.74 * keyDiff) * ao;
    surf += keyTint * broadSpec * 0.48 * ao;
    surf += keyTint * spec * 1.55;
    surf += rimTint * pow(rimDiff, 2.0) * 0.58 * ao;
    surf += keyTint * studioStrip * 0.42 * ao;
    surf += mix(baseMetal, film, u_dispersion) * horizonBand * 0.36;
    surf += mix(keyTint, film, clamp(u_dispersion, 0.0, 1.0)) * fresnel * (0.82 + 0.52 * u_dispersion);
    surf += vec3(0.14, 0.12, 0.10) * fillDiff * 0.25 * ao;

    // Depth atmospheric blend
    float fog = smoothstep(5.6, 2.2, t);
    col = mix(col, surf, fog);
  }

  // Tone mapping & gamma (keep ivory crisp)
  if (u_theme != 2) {
    col = aces(col * 1.08);
    col = pow(col, vec3(0.92));
  } else {
    col = clamp(col, 0.0, 1.0);
  }

  // Anti-banding micro-dither
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (dither - 0.5) / 255.0;

  fragColor = vec4(col, 1.0);
}
`;

export class SculptureEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.ctx2d = null;
    this.program = null;
    this.uniforms = {};

    // Interactive Physics State
    this.state = {
      activeTopo: 0,
      weights: [1, 0, 0, 0],
      targetWeights: [1, 0, 0, 0],
      viscosity: 0.58,
      twist: 1.42,
      dispersion: 0.64,
      speed: 0.85,
      pulse: 0.0,
      compress: 0.0,
      targetCompress: 0.0,
      pointer: { x: 0.15, y: 0.05 },
      targetPointer: { x: 0.15, y: 0.05 },
      orbit: { x: 0.0, y: 0.0 },
      targetOrbit: { x: 0.0, y: 0.0 },
      scroll: 0.0,
      theme: 0, // 0 obsidian, 1 titanium, 2 ivory
      elapsed: 0.0
    };

    this.fps = 60;
    this._frames = 0;
    this._lastFpsStamp = performance.now();
    this._lastTime = performance.now();

    this._initContext();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _compileShader(gl, type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('Shader compile warning:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  _initContext() {
    const gl = this.canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });

    if (!gl) {
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const vs = this._compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = this._compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    if (!vs || !fs) {
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('Program link warning:', gl.getProgramInfoLog(prog));
      return;
    }

    this.gl = gl;
    this.program = prog;
    this.resScale = 1.0;

    // Detect software WebGL (SwiftShader / llvmpipe) to ensure high FPS everywhere
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    if (/swiftshader|llvmpipe|software/i.test(rendererStr)) {
      this.resScale = 0.72;
    }

    // Fullscreen triangle-strip quad
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    this.vao = vao;

    const names = [
      'u_res', 'u_time', 'u_pointer', 'u_orbit', 'u_weights',
      'u_viscosity', 'u_twist', 'u_dispersion', 'u_pulse',
      'u_compress', 'u_scroll', 'u_theme'
    ];
    names.forEach((name) => {
      this.uniforms[name] = gl.getUniformLocation(prog, name);
    });
  }

  resize() {
    const baseDpr = Math.min(window.devicePixelRatio || 1, 1.55);
    const scale = (this.resScale || 1.0) * baseDpr;
    const w = Math.max(320, Math.floor(window.innerWidth * scale));
    const h = Math.max(240, Math.floor(window.innerHeight * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
    }
  }

  setTopology(index) {
    const idx = Math.max(0, Math.min(3, Number(index) || 0));
    this.state.activeTopo = idx;
    this.state.targetWeights = [0, 0, 0, 0];
    this.state.targetWeights[idx] = 1.0;
    this.triggerPulse(0.65);
  }

  setTheme(themeName) {
    const map = { obsidian: 0, titanium: 1, ivory: 2 };
    this.state.theme = map[themeName] ?? 0;
  }

  triggerPulse(amount = 1.0) {
    this.state.pulse = Math.min(1.35, this.state.pulse + amount);
  }

  setCompressing(active) {
    this.state.targetCompress = active ? 1.0 : 0.0;
  }

  updatePointer(normX, normY) {
    this.state.targetPointer.x = normX;
    this.state.targetPointer.y = normY;
  }

  addOrbitDelta(dx, dy) {
    this.state.targetOrbit.x += dx;
    this.state.targetOrbit.y = Math.max(-1.2, Math.min(1.2, this.state.targetOrbit.y + dy));
  }

  setScroll(normScroll) {
    this.state.scroll = normScroll;
  }

  capturePNG() {
    this.render(performance.now());
    return this.canvas.toDataURL('image/png');
  }

  render(now) {
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;

    // FPS Counter
    this._frames++;
    if (now - this._lastFpsStamp >= 500) {
      this.fps = Math.round((this._frames * 1000) / (now - this._lastFpsStamp));
      this._frames = 0;
      this._lastFpsStamp = now;
    }

    const s = this.state;
    s.elapsed += dt * s.speed;

    // Spring-damped interpolation
    const lerpFactor = 1.0 - Math.exp(-6.5 * dt);
    for (let i = 0; i < 4; i++) {
      s.weights[i] += (s.targetWeights[i] - s.weights[i]) * lerpFactor;
    }
    s.pointer.x += (s.targetPointer.x - s.pointer.x) * lerpFactor;
    s.pointer.y += (s.targetPointer.y - s.pointer.y) * lerpFactor;
    s.orbit.x += (s.targetOrbit.x - s.orbit.x) * lerpFactor;
    s.orbit.y += (s.targetOrbit.y - s.orbit.y) * lerpFactor;
    s.compress += (s.targetCompress - s.compress) * (1.0 - Math.exp(-8.0 * dt));
    s.pulse *= Math.exp(-2.8 * dt);

    if (this.gl) {
      const gl = this.gl;
      const u = this.uniforms;
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.uniform2f(u.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(u.u_time, s.elapsed);
      gl.uniform2f(u.u_pointer, s.pointer.x, s.pointer.y);
      gl.uniform2f(u.u_orbit, s.orbit.x, s.orbit.y);
      gl.uniform4fv(u.u_weights, s.weights);
      gl.uniform1f(u.u_viscosity, s.viscosity);
      gl.uniform1f(u.u_twist, s.twist);
      gl.uniform1f(u.u_dispersion, s.dispersion);
      gl.uniform1f(u.u_pulse, s.pulse);
      gl.uniform1f(u.u_compress, s.compress);
      gl.uniform1f(u.u_scroll, s.scroll);
      gl.uniform1i(u.u_theme, s.theme);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (this.ctx2d) {
      this._renderFallback2D();
    }
  }

  _renderFallback2D() {
    const ctx = this.ctx2d;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const s = this.state;

    ctx.fillStyle = s.theme === 2 ? '#ede8de' : '#090a0d';
    ctx.fillRect(0, 0, w, h);

    const cx = w * (0.54 + s.pointer.x * 0.08);
    const cy = h * (0.48 - s.pointer.y * 0.08);
    const baseR = Math.min(w, h) * (0.26 - 0.05 * s.compress + 0.03 * s.pulse);

    const grad = ctx.createRadialGradient(cx - baseR * 0.25, cy - baseR * 0.25, baseR * 0.05, cx, cy, baseR * 1.4);
    if (s.theme === 2) {
      grad.addColorStop(0, 'rgba(180, 128, 68, 0.55)');
      grad.addColorStop(0.55, 'rgba(92, 68, 44, 0.22)');
      grad.addColorStop(1, 'rgba(237, 232, 222, 0)');
    } else {
      grad.addColorStop(0, 'rgba(232, 192, 124, 0.65)');
      grad.addColorStop(0.5, 'rgba(148, 96, 52, 0.22)');
      grad.addColorStop(1, 'rgba(9, 10, 13, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
