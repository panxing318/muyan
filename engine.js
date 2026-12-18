'use strict';
// Real-time parametric point cloud. All scenes share vertex IDs so transitions
// can interpolate positions and normals without rebuilding the renderer.
function fieldEngine(canvas, overlay, reduced) {
  const { PI, sin, cos, abs, sqrt, max, min, pow } = Math,
    T = PI * 2;
  const box = canvas.parentElement,
    ctx = overlay.getContext('2d');
  let gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  });
  let cpu = !gl && canvas.getContext('2d');
  const compact = innerWidth <= 700,
    U = gl ? (compact ? 290 : 436) : 230,
    V = gl ? (compact ? 74 : 98) : 58;
  const count = U * V,
    data = [],
    buffers = [],
    seedData = new Float32Array(count * 3);
  let seed = 2031;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let j = 0; j < seedData.length; j++) seedData[j] = random();
  const far = Array.from({ length: compact ? 100 : 195 }, (_, j) => [
    random() * T,
    0.29 + random() * 0.14,
    random(),
    random(),
    j % 7,
  ]);
  const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
  function make(k) {
    if (data[k]) return;
    const arr = new Float32Array(count * 6);
    for (let a = 0; a < U; a++) {
      let u = (a / U) * T,
        t = 2 * u + 0.31,
        r = 2.26 + 1.16 * cos(3 * u);
      const cx = r * cos(t),
        cy = r * sin(t),
        cz = 1.14 * sin(3 * u);
      const dr = -3.48 * sin(3 * u),
        dx = dr * cos(t) - 2 * cy,
        dy = dr * sin(t) + 2 * cx,
        dz = 3.42 * cos(3 * u);
      const norm = Math.hypot(dx, dy),
        len = Math.hypot(norm, dz),
        rx = dy / norm,
        ry = -dx / norm;
      const ax = (-ry * dz) / len,
        ay = (rx * dz) / len,
        az = -norm / len;
      for (let b = 0; b < V; b++) {
        const i = a * V + b,
          h = i * 3,
          m = i * 6,
          j = seedData[h],
          f = seedData[h + 1],
          g = seedData[h + 2];
        let v = (T * b) / V,
          s = sin(v),
          c = cos(v),
          x,
          y,
          z,
          nx,
          ny,
          nz;
        if (k === 0) {
          nx = rx * c + ax * s;
          ny = ry * c + ay * s;
          nz = az * s;
          const tube =
            0.56 + 0.065 * sin(6 * u + 0.6) + 0.038 * cos(v * 9 + u * 12) + 0.015 * cos(3 * v + 8 * u);
          x = (cx + tube * nx) * 0.99;
          y = (cy + tube * ny) * 0.99;
          z = (cz + tube * nz) * 0.99;
        } else if (k === 1 || k === 4) {
          let theta = (PI * (b + 0.5)) / V,
            rad = sin(theta),
            p = u + theta * 0.31;
          nx = rad * cos(p);
          ny = cos(theta);
          nz = rad * sin(p);
          let d =
            k === 1
              ? 3.15 + 0.35 * sin(6 * p + theta * 4) * rad + 0.24 * cos(9 * theta)
              : 3.02 + 0.064 * sin(8 * p) * sin(12 * theta);
          if (k === 4) {
            if (b % 7 && a % 20) d *= 0.69 + 0.25 * sin(7 * p + 9 * theta);
            if ((a + b) % 21 === 0) d *= 1.17;
          }
          x = d * nx;
          y = d * ny;
          z = d * nz;
        } else if (k === 2) {
          const p = u * 3 + v,
            rad = 2.72 + cos(p) * 1.12;
          nx = cos(p) * cos(u);
          ny = sin(p);
          nz = cos(p) * sin(u);
          x = rad * cos(u);
          y = 1.35 * sin(p) + 0.86 * sin(2 * u);
          z = rad * sin(u);
        } else if (k === 3) {
          const level = a % 4,
            edge = 2.26,
            q = (2 * Math.floor(a / 4)) / (Math.floor(U / 4) - 1) - 1;
          x = q * edge;
          z = ((b / (V - 1)) * 2 - 1) * edge;
          y = (level - 1.5) * 1.6 + (a % 8 >= 4 ? 0.065 : -0.065);
          nx = q * 0.4;
          ny = 0.7;
          nz = z * 0.22;
          if (b < 3 || b >= V - 3 || abs(q) > 0.96) y += 0.21 * (j - 0.5);
          if ((a % 16 === 0 || a % 16 === 1) && b % 17 === 0) y += (f - 0.5) * 1.2;
        } else {
          const p = u * 1.5 + v * 1.4;
          x = (a / U - 0.5) * 7.8;
          z = (b / V - 0.5) * 5.2;
          y = 1.2 * sin(p * 0.72) + 0.74 * cos(v * 0.85 - u * 1.22) + 0.42 * cos(v * 1.74 + u * 1.5);
          nx = -0.64 * cos(p);
          ny = 1;
          nz = -0.7 * cos(p * 0.72) + 0.65 * sin(v * 0.85 - u * 1.22);
        }
        const fuzz = (g - 0.5) * 0.048 + pow(j, 58) * f * (k === 3 ? 0.19 : 0.81);
        arr[m] = x + fuzz * nx;
        arr[m + 1] = y + fuzz * ny;
        arr[m + 2] = z + fuzz * nz;
        arr[m + 3] = nx;
        arr[m + 4] = ny;
        arr[m + 5] = nz;
      }
    }
    data[k] = arr;
    if (gl) buffers[k] = upload(arr);
  }
  const vertex = `
 precision highp float;
 attribute vec3 p0,p1,n0,n1,entropy;
 uniform float morph,clock,spread,night,unit;
 uniform mat3 rot;
 uniform vec2 pointer;
 varying vec3 color;
 varying float opacity;
 void main(){
  vec3 e=entropy;
  float h=clamp(morph*1.36-.36*e.x,0.,1.);
  h=h*h*(3.-2.*h);
  vec3 p=mix(p0,p1,h);
  vec3 norm=normalize(mix(n0,n1,h)+.0001);
  float a=sin(p.y*2.6+p.x*.8-clock*1.4+p.z*.8);
  vec3 drift=sin(e*153.+clock*.41);
  p+=norm*(.038*a+pow(e.z,19.)*(.085+.085*sin(clock+e.y*9.)));
  float split=spread+sin(3.14159265*h)*.073;
  p+=split*(drift*2.1+p*e.y);
  p=rot*p;
  norm=rot*norm;
  float d=1./(1.-p.z*.034);
  vec2 xy=p.xy*.166*d;
  float gate=smoothstep(.02,1.,sin(3.14159265*morph));
  float spin=6.28318*(e.z+e.x*.19)+morph*2.7+clock*.16;
  float radius=.32+.39*pow(e.x,1.75)+.095*sin(4.*spin+e.x*5.+clock*.67)+.072*e.y;
  float phase=spin+.74*sin(2.*e.x+clock*.4)+.18*e.x;
  xy=mix(xy,radius*vec2(cos(phase),sin(phase)),gate);
  vec2 offset=xy-pointer;
  float push=exp(-dot(offset,offset)*80.);
  xy+=offset*push*1.1;
  gl_Position=vec4(xy,-p.z*.062,1.);
  float edge=abs(norm.z);
  float light=max(0.,dot(norm,normalize(vec3(-.46,.74,.54))));
  float spec=pow(max(0.,dot(norm,normalize(vec3(-.37,.55,.74)))),10.);
  float fres=pow(1.-edge,2.);
  float band=sin(p.y*3.-clock*1.15+p.z*.76);
  float tone=.21+.42*light+.15*p.z+.10*(e.x-.5)+.04*band;
  vec3 base=mix(vec3(.005,.026,.38),vec3(.015,.229,1.),smoothstep(-.01,.45,tone));
  base=mix(base,vec3(.35,.79,1.),smoothstep(.46,.96,tone));
  base=mix(base,vec3(.86,.995,1.),clamp(spec*.83+fres*.08+pow(e.y,24.)*.25+push*.48,0.,1.));
  color=mix(base,vec3(.78,.88,1.),clamp((-p.z-1.)*.175,0.,.62));
  color=mix(color,vec3(.04,.23,.8)+base*.70+vec3(.12,.27,.39)*pow(e.z,4.),night);
  opacity=clamp(1.20-(e.x>.89?.26:0.)-max(0.,-p.z)*.075-split*.16,.35,1.);
  gl_PointSize=unit*(.72+e.y*.53+pow(e.y,20.)*1.25)*d*(.94+.12*a)*(1.-.26*split)*(1.-.45*gate);
 }`;
  const fragment = `
 precision mediump float;
 varying vec3 color;
 varying float opacity;
 void main(){
  vec2 q=gl_PointCoord;
  float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
  vec3 c=color;
  if(q.y<.20)c=mix(c,vec3(.76,.92,1.),.19);
  else if(q.x>.8||q.y>.88)c*=.72;
  gl_FragColor=vec4(c,opacity*smoothstep(.0,.11,edge));
 }`;
  let program,
    seeds,
    locations = {};
  function upload(a) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    return b;
  }
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function bind(name, buffer, stride, start) {
    let a = locations[name];
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(a, 3, gl.FLOAT, false, stride, start);
    gl.enableVertexAttribArray(a);
  }
  function init() {
    if (!gl) return;
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    gl.useProgram(program);
    for (const name of ['p0', 'p1', 'n0', 'n1', 'entropy'])
      locations[name] = gl.getAttribLocation(program, name);
    for (const name of ['morph', 'rot', 'night', 'spread', 'clock', 'unit', 'pointer'])
      locations[name] = gl.getUniformLocation(program, name);
    seeds = upload(seedData);
    bind('entropy', seeds, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    data.forEach((d, i) => {
      if (d) buffers[i] = upload(d);
    });
  }
  init();
  make(0);
  let w = 0,
    D = 1,
    frameId = 0,
    then = -100,
    t = 0,
    previous = 0,
    next = 0,
    h = 1,
    manual = 0,
    pulse = 0,
    night = 0,
    spread = 0;
  let tx = 0,
    ty = 0,
    ox = 0,
    oy = 0,
    yaw = 0,
    pitch = 0,
    dx = 0,
    dy = 0,
    px = 3,
    py = 3,
    drag = null,
    shown = true;
  function resize() {
    w = box.clientWidth;
    D = min(devicePixelRatio, 2, 1800 / w);
    canvas.width = canvas.height = overlay.width = overlay.height = Math.round(w * D);
    ctx.setTransform(D, 0, 0, D, 0, 0);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    start();
  }
  function matrix(x, y, z) {
    const a = cos(x),
      b = sin(x),
      c = cos(y),
      d = sin(y),
      e = cos(z),
      f = sin(z);
    return [
      c * e,
      c * f,
      -d,
      b * d * e - a * f,
      b * d * f + a * e,
      b * c,
      a * d * e + b * f,
      a * d * f - b * e,
      a * c,
    ];
  }
  const cssPalette = Array.from(
    { length: 40 },
    (_, k) => 'hsl(' + (231 - k * 0.54) + ' 98% ' + (24 + k * 1.49) + '%)',
  );
  function software(mat, amount) {
    cpu.clearRect(0, 0, w * D, w * D);
    const src = data[previous],
      dst = data[next],
      size = w * D;
    for (let i = 0; i < count; i++) {
      const m = i * 6,
        e = i * 3,
        g = seedData[e],
        j = seedData[e + 1],
        f = seedData[e + 2];
      const interp = (n) => src[m + n] + (dst[m + n] - src[m + n]) * amount;
      const x = interp(0) + spread * (g - 0.5) * 6,
        y = interp(1) + spread * (j - 0.5) * 6,
        z = interp(2) + spread * (f - 0.5) * 6;
      const depth = x * mat[2] + y * mat[5] + z * mat[8],
        d = 1 / (1 - depth * 0.034);
      let X = (mat[0] * x + mat[3] * y + mat[6] * z) * d * 0.166,
        Y = (mat[1] * x + mat[4] * y + mat[7] * z) * d * 0.166;
      if (amount > 0 && amount < 1) {
        const gate = sin(PI * amount),
          spin = T * (f + g * 0.19) + amount * 2.7 + t * 0.16;
        const r = 0.32 + 0.4 * g * g + 0.09 * sin(4 * spin + g * 5 + t * 0.67) + 0.07 * j;
        const phase = spin + 0.74 * sin(2 * g + t * 0.4) + 0.18 * g;
        X = X * (1 - gate) + r * cos(phase) * gate;
        Y = Y * (1 - gate) + r * sin(phase) * gate;
      }
      const push = Math.exp(-((X - px) ** 2 + (Y - py) ** 2) * 75);
      const shade = clamp(0.38 + depth * 0.097 + interp(4) * 0.22 + f * 0.33 - 0.1 + night * 0.25);
      cpu.globalAlpha = 0.5 + 0.39 * f;
      cpu.fillStyle = cssPalette[Math.round(39 * shade)];
      const side = size * (0.0038 + 0.0031 * j) * d;
      cpu.fillRect(
        size * (0.5 + (X + (X - px) * push) * 0.5),
        size * (0.5 - (Y + (Y - py) * push) * 0.5),
        side,
        side,
      );
    }
  }
  function characters(mat, amount) {
    ctx.clearRect(0, 0, w, w);
    const chars = '01+=:#*[]{}<>/%';
    const accent = night > 0.5 ? '#96dfff' : '#114bfb',
      font = max(9, w * 0.014);
    ctx.font = '500 ' + font + 'px Mono,monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < far.length; i++) {
      let [a, r, f, g, q] = far[i];
      a += t * (f - 0.5) * 0.23;
      const radius = r * (0.95 + 0.06 * cos(a * 4 + t * 0.52 + g)) + 0.16 * spread;
      const x = w * (0.5 + radius * cos(a) + ox * 0.034 * f),
        y = w * (0.5 + radius * sin(a) * 0.92 + oy * 0.03 * f);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.17 + 0.65 * (0.5 + 0.5 * sin(g * 80 + t * 1.1));
      if (q < 3) ctx.fillText(chars[(i + Math.floor(t * 0.7 + f * 15)) % chars.length], x, y);
      else if (q === 3) {
        ctx.fillRect(x - 4, y, 9, 1);
        ctx.fillRect(x, y - 4, 1, 9);
      } else ctx.fillRect(x, y, 1 + f * 4, 1 + f * 4);
    }
    // Sparse foreground glyphs follow actual 3D points, including during a morph.
    const src = data[previous],
      dst = data[next];
    for (let i = 11; i < count; i += 63) {
      const m = i * 6;
      const x = src[m] + (dst[m] - src[m]) * amount,
        y = src[m + 1] + (dst[m + 1] - src[m + 1]) * amount,
        z = src[m + 2] + (dst[m + 2] - src[m + 2]) * amount;
      const d = mat[2] * x + mat[5] * y + mat[8] * z;
      if (d < 0.38) continue;
      const s = 0.083 / (1 - 0.034 * d),
        u = 0.5 + s * (mat[0] * x + mat[3] * y + mat[6] * z),
        v = 0.5 - s * (mat[1] * x + mat[4] * y + mat[7] * z);
      ctx.globalAlpha = 0.9 * (1 - clamp(spread)) * (1 - Math.sin(PI * amount));
      ctx.fillStyle = i % 4 ? '#f3ffff' : accent;
      ctx.fillText(chars[(i + Math.floor(t * 0.9)) % chars.length], u * w, v * w);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    frameId = 0;
    if (!shown || document.hidden || !w) return;
    const dt = min(0.05, (now - then) * 0.001);
    if (!reduced.matches && dt < (gl ? 0.015 : 0.032)) {
      start();
      return;
    }
    then = now;
    if (!reduced.matches) t += dt;
    if (manual) {
      h = clamp((now - manual) / 1150);
      if (h === 1) manual = 0;
    }
    const smooth = 1 - Math.exp(-dt * 7);
    ox += (tx - ox) * smooth;
    oy += (ty - oy) * smooth;
    if (!drag) {
      dx *= 0.916;
      dy *= 0.916;
      yaw += dx;
      pitch += dy;
    }
    const angle = h * h * (3 - 2 * h);
    const tilt = [0.12, 0.4, 0.69, 0.36, 0.34, 0.47],
      turn = [-0.04, 0.25, 0.1, 0.65, -0.26, 0.11],
      roll = [0.29, 0, 0.28, 0, -0.24, 0.12];
    const at = (a) => a[previous] + (a[next] - a[previous]) * angle;
    const mat = matrix(
      at(tilt) + pitch + oy * (0.28 - 0.17 * night) + (0.12 - 0.085 * night) * sin(t * 0.45),
      at(turn) + yaw + ox * 0.46 + 0.16 * sin(t * 0.35),
      at(roll) + 0.13 * sin(0.37 * t) + t * 0.034 * (1 - night),
    );
    spread = (reduced.matches ? 0 : Math.pow(pulse, 1.6)) + 0.105 * sin(PI * angle);
    pulse = max(0, pulse - dt * 0.68);
    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      bind('p0', buffers[previous], 24, 0);
      bind('n0', buffers[previous], 24, 12);
      bind('p1', buffers[next], 24, 0);
      bind('n1', buffers[next], 24, 12);
      gl.uniformMatrix3fv(locations.rot, false, mat);
      gl.uniform1f(locations.clock, t);
      gl.uniform1f(locations.morph, h);
      gl.uniform1f(locations.spread, spread);
      gl.uniform1f(locations.night, night);
      gl.uniform1f(locations.unit, w * D * (compact ? 0.0069 : 0.005));
      gl.uniform2f(locations.pointer, px, py);
      gl.drawArrays(gl.POINTS, 0, count);
    } else software(mat, angle);
    characters(mat, angle);
    if (!reduced.matches) start();
  }
  function start() {
    if (!frameId && shown && !document.hidden) frameId = requestAnimationFrame(frame);
  }
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    if (shown) start();
  }).observe(box);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', start);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    shown = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    init();
    shown = true;
    resize();
  });
  box.onpointerdown = (e) => {
    if (e.button !== 0) return;
    box.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, length: 0 };
    dx = dy = 0;
  };
  box.onpointermove = (e) => {
    if (!drag) return;
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y;
    drag.length += abs(x) + abs(y);
    drag.x = e.clientX;
    drag.y = e.clientY;
    yaw += x * 0.009;
    pitch += y * 0.009;
    dx = clamp(x * 0.004, -0.08, 0.08);
    dy = clamp(y * 0.004, -0.08, 0.08);
    start();
  };
  box.onpointerup = () => {
    if (drag && drag.length < 6) pulse = 1;
    drag = null;
    px = py = 3;
    start();
  };
  box.onpointercancel = () => {
    drag = null;
    px = py = 3;
  };
  window.addEventListener('pointermove', (e) => {
    if (!shown || reduced.matches || e.pointerType === 'touch') return;
    const r = box.getBoundingClientRect();
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
    px = (2 * (e.clientX - r.x)) / w - 1;
    py = 1 - (2 * (e.clientY - r.y)) / w;
  });
  document.addEventListener('pointerleave', () => {
    px = py = 3;
    tx = ty = 0;
  });
  resize();
  return {
    change(k) {
      make(k);
      previous = h < 0.5 ? previous : next;
      next = k;
      manual = reduced.matches ? 0 : performance.now();
      h = manual ? 0 : 1;
      start();
    },
    scroll(a, b, m, dark) {
      make(a);
      make(b);
      previous = a;
      next = b;
      h = reduced.matches ? Math.round(m) : m;
      manual = 0;
      night = dark;
      start();
    },
    reset() {
      yaw = pitch = dx = dy = 0;
    },
  };
}
