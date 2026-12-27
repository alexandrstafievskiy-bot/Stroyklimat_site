// The customer's room as an engineer's model: walls, ducts to scale, plain furniture, moving air, sizes in metres.
// Plain WebGL 2 without libraries. When it is not available, the calculator falls back to its flat drawing.
import { MAT, Mesh, STRIDE } from './mesh.js';
import { furnish } from './furnish.js';

const DASHES = 1, STEPS = 12; // moving arrows on every stream, pieces in an arrow
const SUPPLY = [0.1, 0.41, 0.84], EXHAUST = [0.81, 0.25, 0.14];

// ── Geometry ──
export const plan = (area) => { const a = Math.sqrt(area * 1.45); return { a, b: area / a }; };

/** Fills the mesh; returns where the furniture starts in the index list and where the ducts run. */
export function buildRoom(m, room, area, h, res) {
  const { a, b } = plan(area), dia = res.duct / 1000, r = dia / 2, t = 0.14, y = h - r - Math.min(0.14, h * 0.04), wall = 0xe9eef0;
  m.reset();
  // Base, floor with a one-metre grid and the two far walls with a cut edge.
  m.box(a / 2 - t / 2, -0.16, b / 2 - t / 2, a + t, 0.155, b + t, 0xb4c3c9, 0.01);
  m.sheet(0, 0, a, b, 0, 0xf6f8f8, MAT.grid);
  m.box(a / 2 - t / 2, 0, -t / 2, a + t, h, t, wall, 0.004); m.box(-t / 2, 0, b / 2, t, h, b, wall, 0.004);
  m.box(a / 2 - t / 2, h, -t / 2, a + t, 0.03, t, 0x16323c, 0.004); m.box(-t / 2, h, b / 2, t, 0.03, b, 0x16323c, 0.004);
  const sill = room === 'store' ? Math.min(h - 1.1, 2.6) : 0.9, wh = Math.min(room === 'store' ? 0.7 : 1.3, h - sill - 0.4), n = Math.max(1, Math.floor(b / 2.6)), ww = Math.min(1.4, (b / n) * 0.6);
  if (wh > 0.3 && room !== 'kitchen') for (let i = 0; i < n; i += 1) m.at(0, sill, ((i + 0.5) * b) / n, Math.PI / 2, () => { m.box(0, 0, 0.006, ww + 0.1, wh, 0.02, 0xffffff, 0.004); m.box(0, 0.05, 0.018, ww, wh - 0.1, 0.004, 0xd3e4eb, 0, MAT.glow); });
  // Ducts with hangers and round diffusers. They cast no shadow: stripes across the floor would only confuse.
  const k0 = m.k;
  const lines = Math.min(3, res.systems) * 2, runs = Array.from({ length: lines }, (_, i) => [i % 2 ? 'ex' : 'in', (b * (i + 0.5)) / lines]), count = Math.max(2, Math.round(a / 3.2)), xs = Array.from({ length: count }, (_, i) => a * (0.13 + (0.74 * i) / (count - 1)));
  for (const [kind, z] of runs) {
    m.rod([0.01, y, z], [a * 0.985, y, z], r, r, 0xc3ced3, { seg: 36, mat: MAT.duct, pitch: Math.max(0.16, dia * 0.42), caps: false });
    m.rod([a * 0.985 - 0.05, y, z], [a * 0.985, y, z], r * 1.05, r * 1.05, 0x9fb0b7, { seg: 36, mat: MAT.steel });
    m.rod([a * 0.985, y, z], [a * 0.985 + 0.004, y, z], r * 0.93, r * 0.93, kind === 'in' ? 0x2b78dc : 0xcf4a2c, { seg: 36 });
    for (let x = a * 0.07; x < a; x += Math.max(1.6, a / 6)) { m.rod([x - 0.02, y, z], [x + 0.02, y, z], r * 1.025, r * 1.025, 0x8fa1a8, { seg: 30, caps: false }); for (const s of [-1, 1]) m.rod([x, y, z + s * r], [x, h, z + s * r], 0.008, 0.008, 0x5d6f77, { seg: 5, caps: false }); }
    const q = Math.min(0.2, Math.max(0.09, r * 0.62));
    for (const x of xs) { m.rod([x, y - r * 0.86, z], [x, y - r - 0.09, z], q * 0.62, q * 0.62, 0xaebcc2, { seg: 16, caps: false }); m.rod([x, y - r - 0.09, z], [x, y - r - 0.13, z], q * 0.66, q, 0xf4f6f6, { seg: 20 }); m.rod([x, y - r - 0.131, z], [x, y - r - 0.138, z], q * 0.72, q * 0.4, kind === 'in' ? 0x2b78dc : 0xcf4a2c, { seg: 18 }); }
  }
  const k1 = m.k;
  // Wall-mounted cooling units, one for about every 5 kW.
  if (room !== 'kitchen' && room !== 'store') { const units = Math.max(1, Math.min(Math.floor(a / 1.9), Math.round(res.cold / 5))), uy = Math.min(h - 0.42, 2.25); for (let i = 0; i < units; i += 1) m.at((a * (i + 0.5)) / units, uy, 0.11, 0, () => { m.box(0, 0, 0, 0.86, 0.29, 0.21, 0xffffff, 0.035); m.box(0, 0.03, 0.1, 0.78, 0.035, 0.02, 0x9fb0b7, 0.006); }); }
  furnish(m, room, a, b, h, y - r - 0.15);
  return { a, b, h, area, y, r, xs, runs, ducts: [k0, k1], count: m.k };
}

// ── Matrices, column-major ──
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function look(eye, at) { const f = norm(eye.map((v, i) => v - at[i])), s = norm(cross([0, 1, 0], f)), u = cross(f, s); return new Float32Array([s[0], u[0], f[0], 0, s[1], u[1], f[1], 0, s[2], u[2], f[2], 0, -dot(s, eye), -dot(u, eye), -dot(f, eye), 1]); }
const project = (M, [x, y, z]) => { const w = M[3] * x + M[7] * y + M[11] * z + M[15]; return [(M[0] * x + M[4] * y + M[8] * z + M[12]) / w, (M[1] * x + M[5] * y + M[9] * z + M[13]) / w]; };

/**
 * Nearly parallel view, like a drawing. The bigger the floor, the bigger the room in the frame: 10 m² takes about half of it, 400 m² all.
 * A higher ceiling makes the walls grow, the floor keeps its size while there is space.
 */
export function camera({ a, b, h, area }, turn, aspect, head = 0.05) { // head: free strip above for the labels
  const az = Math.PI / 4 + turn, el = 0.6, dir = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], fov = 0.14, t = 1 / Math.tan(fov / 2);
  const least = head > 0.1 ? 0.6 : 0.48, share = least + (1 - least) * Math.max(0, (Math.sqrt(area) - 3.16) / 16.84) ** 0.45;
  const side = head > 0.1 ? 0.2 : 0.11; // room for the height label on the left
  let M, eye;
  const shot = (H, dist, sx, sy) => {
    const at = [a / 2, H * 0.36, b / 2], n = dist * 0.5, f = dist * 1.8; eye = at.map((v, k) => v + dir[k] * dist);
    M = mul(new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, sx, sy, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]), look(eye, at));
    const q = []; for (const x of [-0.14, a + 0.75]) for (const y of [-0.16, H]) for (const z of [-0.14, b + 0.75]) if (y < H || (x < a && z < b) || x < 0 || z < 0) q.push(project(M, [y === H ? Math.min(x, a) : x, y, y === H ? Math.min(z, b) : z]));
    return [0, 1].flatMap((k) => [Math.min(...q.map((v) => v[k])), Math.max(...q.map((v) => v[k]))]);
  };
  const fit = (H) => { let dist = 14 * Math.max(a, b, H); for (let i = 0; i < 4; i += 1) { const [x0, x1, y0, y1] = shot(H, dist, 0, 0); dist *= Math.max((x1 - x0) / (1.96 - side), (y1 - y0) / (1.94 - head * 2)); } return dist; };
  const dist = Math.max(fit(3) / share, fit(h)), [x0, x1, y0, y1] = shot(h, dist, 0, 0);
  shot(h, dist, (x0 + x1) / 2 - side / 2, (y0 + y1) / 2 + head);
  return { M, eye };
}

// ── Shaders ──
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 e;
uniform mat4 uM, uL; out vec3 vP, vN, vC; out vec4 vS; flat out int vMat; out float vU;
void main(){ vec3 q = p; vP = q; vN = n; vC = c; vMat = int(e.x + .5); vU = e.y; vS = uL * vec4(q + n * .025, 1.); gl_Position = uM * vec4(q, 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vC; in vec4 vS; flat in int vMat; in float vU; uniform vec3 uEye, uSun; uniform sampler2DShadow uShadow; uniform float uTexel; out vec4 o;
float line(float x, float w){ float d = abs(fract(x + .5) - .5), a = fwidth(x); return 1. - smoothstep(w, w + a * 1.5, d); }
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP), base = vC; float gloss = .04, shine = 24.;
  if (vMat == 3) { o = vec4(pow(base * (.94 + .1 * N.y), vec3(1. / 2.2)), 1.); return; }
  if (vMat == 10) { base *= 1. - .34 * max(line(vP.x, .012), line(vP.z, .012)); gloss = 0.; }
  vec3 q = vS.xyz / vS.w * .5 + .5; float ndl = max(dot(N, uSun), 0.), lit = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) lit += texture(uShadow, vec3(q.xy + vec2(x, y) * uTexel * 1.3, q.z - .0012));
  lit /= 9.; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) lit = 1.;
  float ao = 1.; if (vMat == 10) ao -= .22 * exp(-vP.x * 4.) + .22 * exp(-vP.z * 4.); else ao = mix(.8, 1., smoothstep(-.05, .55, vP.y));
  vec3 sky = mix(vec3(.70, .73, .75), vec3(.92, .95, .97), N.y * .5 + .5) * .64 * ao, sun = vec3(1., .985, .96) * .74 * ndl * lit;
  vec3 R = reflect(-V, N), H = normalize(V + uSun), col;
  if (vMat == 1 || vMat == 2) {
    float s = 1.; if (vMat == 1) { float f = fract(vU), w = clamp(fwidth(vU) * 1.2, .03, .5); s = 1. - .2 * (1. - smoothstep(w, w * 2.2, min(f, 1. - f))) + .1 * smoothstep(.08, .16, f) * (1. - smoothstep(.16, .32, f)); }
    float env = mix(.42, 1.08, smoothstep(-.5, .75, R.y)) + .22 * smoothstep(.1, .0, abs(R.y - .28)) - .16 * smoothstep(.16, .0, abs(R.y + .02));
    col = base * s * (env * .86 * (.72 + .28 * ao) + sun * .3) + vec3(.5) * pow(max(dot(N, H), 0.), 46.) * lit;
  } else col = base * (sky + sun) + vec3(gloss) * pow(max(dot(N, H), 0.), shine) * lit + vec3(gloss * .5) * pow(1. - max(dot(N, V), 0.), 4.);
  o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
}`;
const VD = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uL; void main(){ gl_Position = uL * vec4(p, 1.); }`;
const FD = `#version 300 es
precision mediump float; void main(){}`;
const VA = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; uniform mat4 uM; out vec4 vC; void main(){ vC = c; gl_Position = uM * vec4(p, 1.); }`;
const FA = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o; void main(){ o = vec4(vC.rgb * vC.a, vC.a); }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  return new Proxy({}, { get: (memo, k) => (k === 'use' ? () => gl.useProgram(p) : (memo[k] ??= gl.getUniformLocation(p, k))) });
}

// ── The scene on the page ──
/** Returns { set(room, area, height, res) } or null when the browser has no WebGL 2. labels(points) draws the call-outs. */
export function createScene(host, labels, onLost) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let main, depth, air;
  try { main = program(gl, VS, FS); depth = program(gl, VD, FD); air = program(gl, VA, FA); } catch (err) { console.warn('3D view is off:', err.message); return null; }

  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  [[3, 0], [3, 3], [3, 6], [2, 9]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4); });
  const airVao = gl.createVertexArray(), airVb = gl.createBuffer(); gl.bindVertexArray(airVao); gl.bindBuffer(gl.ARRAY_BUFFER, airVb);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  const SIZE = matchMedia('(max-width: 800px)').matches ? 1024 : 2048, map = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const mesh = new Mesh(), sun = norm([0.72, 1.25, 0.52]), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let g, L, paths = [], streams = new Float32Array(0), turn = 0, shadow = true, dirty = true, seen = true, raf = 0, last = 0, pace = 0.4;

  function set(room, area, height, res) {
    g = buildRoom(mesh, room, area, height, res);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.v.subarray(0, mesh.n * STRIDE), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.i.subarray(0, mesh.k), gl.DYNAMIC_DRAW);
    const c = [g.a / 2, g.h / 2, g.b / 2], R = Math.hypot(g.a, g.b, g.h) / 2 + 0.4, V = look(c.map((v, i) => v + sun[i] * R * 2), c);
    L = mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / (2 * R), 0, 0, 0, -1, 1]), V);
    // Air leaves the blue diffusers sideways and down, and rises into the red ones.
    const low = Math.min(1.7, (g.y - g.r) * 0.62), reach = Math.min(1.25, g.a / g.xs.length / 2.1); paths = [];
    let n = 0; for (const [k, z] of g.runs) for (const x of g.xs) for (let i = 0; i < 3; i += 1) { const t = (i / 3) * Math.PI * 2 + 0.5, top = [x, g.y - g.r - 0.16, z], dx = Math.cos(t) * reach, dz = Math.sin(t) * reach * 0.8, end = [Math.max(0.2, Math.min(g.a - 0.2, x + dx)), top[1] - low, Math.max(0.2, Math.min(g.b - 0.2, z + dz))], mid = k === 'in' ? [end[0] * 0.75 + x * 0.25, top[1] - low * 0.16, end[2] * 0.75 + z * 0.25] : [x + dx * 0.12, top[1] - low * 0.5, z + dz * 0.12]; paths.push({ p: k === 'in' ? [top, mid, end] : [end, mid, top], c: k === 'in' ? SUPPLY : EXHAUST, o: (n++ * 0.37) % 1 }); }
    streams = new Float32Array(paths.length * DASHES * STEPS * 6 * 7); pace = 0.22 + Math.min(0.5, res.rate * 0.03);
    dirty = shadow = true; wake();
  }

  function flow(now, eye, px) {
    let o = 0; const wide = px * 2.3, // px: one screen pixel in metres, so the arrows read the same in a small and a big room
      at = (p, t) => [0, 1, 2].map((k) => (1 - t) ** 2 * p[0][k] + 2 * t * (1 - t) * p[1][k] + t * t * p[2][k]);
    for (const { p, c, o: shift } of paths) for (let d = 0; d < DASHES; d += 1) {
      const head = calm ? (d + 1) / DASHES : ((now * 0.001 * pace + shift + d / DASHES) % 1) * 1.45; let prev;
      for (let s = 0; s <= STEPS; s += 1) {
        // a thin tail that swells, then a real arrow head on the last quarter
        const k = s / STEPS, t = Math.max(0, Math.min(1, head - 0.62 * (1 - k))), q = at(p, t), q2 = at(p, Math.min(1, t + 0.02)), q1 = at(p, Math.max(0, t - 0.02)), side = cross([q2[0] - q1[0], q2[1] - q1[1], q2[2] - q1[2]], [eye[0] - q[0], eye[1] - q[1], eye[2] - q[2]]), l = Math.hypot(...side) || 1;
        const tip = k > 0.745, fade = Math.min(1, k * 1.5) * Math.min(1, t * 8) * Math.min(1, Math.max(0, 1.45 - head) * 4) * 0.8, piece = (w) => [side.map((v, i) => q[i] + (v / l) * w), side.map((v, i) => q[i] - (v / l) * w)];
        const [A, B] = piece(wide * (tip ? (2.5 * (1 - k)) / 0.25 : 0.15 + k * 0.85));
        if (prev) for (const [v, z] of [[prev.A, prev.fade], [prev.B, prev.fade], [A, fade], [A, fade], [prev.B, prev.fade], [B, fade]]) { streams[o++] = v[0]; streams[o++] = v[1]; streams[o++] = v[2]; streams[o++] = c[0]; streams[o++] = c[1]; streams[o++] = c[2]; streams[o++] = z; }
        prev = { A, B, fade };
      }
    }
    return o / 7;
  }

  function frame(now) {
    raf = 0; if (!g || gl.isContextLost()) return;
    const moving = seen && !document.hidden && !calm;
    if (!dirty && now - last < 30) { if (moving) wake(); return; } // the air needs about 30 frames a second, not more
    last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(w < 520 ? 3 : 2, devicePixelRatio || 1); if (!w || !h) return;
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    const { M, eye } = camera(g, turn, w / h, w < 520 ? 0.17 : 0.05);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(vao);
    if (shadow) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SIZE, SIZE); gl.clear(gl.DEPTH_BUFFER_BIT); depth.use(); gl.uniformMatrix4fv(depth.uL, false, L); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.drawElements(gl.TRIANGLES, g.ducts[0], gl.UNSIGNED_INT, 0); gl.drawElements(gl.TRIANGLES, g.count - g.ducts[1], gl.UNSIGNED_INT, g.ducts[1] * 4); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); shadow = false; }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    main.use(); gl.uniformMatrix4fv(main.uM, false, M); gl.uniformMatrix4fv(main.uL, false, L); gl.uniform3fv(main.uEye, eye); gl.uniform3fv(main.uSun, sun); gl.uniform1f(main.uTexel, 1 / SIZE); gl.uniform1i(main.uShadow, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0);
    const n = flow(now, eye, (Math.hypot(eye[0] - g.a / 2, eye[1], eye[2] - g.b / 2) * 2 * Math.tan(0.07)) / h * Math.min(1, w / 520)); gl.bindVertexArray(airVao); gl.bindBuffer(gl.ARRAY_BUFFER, airVb); gl.bufferData(gl.ARRAY_BUFFER, streams, gl.STREAM_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); air.use(); gl.uniformMatrix4fv(air.uM, false, M); gl.drawArrays(gl.TRIANGLES, 0, n); gl.depthMask(true);
    if (dirty) {
      const at = (...p) => { const q = project(M, p); return [(q[0] + 1) / 2, (1 - q[1]) / 2]; }, last = g.runs.length - 1;
      labels({ ex: at(g.a * 0.1, g.y + g.r * 0.7, g.runs[last][1]), in: at(g.a * 0.8, g.y + g.r * 0.7, g.runs[0][1]), a: g.a, b: g.b, h: g.h,
        sizes: [[at(0, 0, g.b + 0.4), at(g.a, 0, g.b + 0.4), g.a, 'below'], [at(g.a + 0.4, 0, g.b), at(g.a + 0.4, 0, 0), g.b, 'right'], [at(-0.14, 0, g.b + 0.25), at(-0.14, g.h, g.b + 0.25), g.h, 'left']] });
    }
    dirty = false; if (moving) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  // Turning the room with a mouse or a finger; vertical swipes still scroll the page.
  let from = null;
  canvas.addEventListener('pointerdown', (e) => { from = { x: e.clientX, turn }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!from) return; turn = Math.max(-0.62, Math.min(0.62, from.turn - (e.clientX - from.x) / 420)); dirty = true; wake(); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { from = null; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  new ResizeObserver(() => { dirty = true; wake(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { dirty = true; wake(); } }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  host.prepend(canvas);
  return { set, canvas };
}
