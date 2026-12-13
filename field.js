// A sculpted bundle of curves. Each sample holds a point, a normal and a
// binormal so the particles can follow the same spatial path as the filaments.
(() => {
  const canvas = document.querySelector('#field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = Math.PI * 2;
  const { sin, cos, hypot } = Math;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const controls = document.querySelector('.art-controls');
  const pause = controls.querySelector('.pause');
  const figures = ['Orbital', 'Interference', 'Helix'];
  const resolution = 360;
  const steps = [];
  let active = 0;
  let dots, lines;
  let time = 0;
  let paused = reduced.matches;
  let onscreen = true;
  let frame = null;
  let last = 0;
  let px = 0, py = 0, mx = 0, my = 0;

  // Seeded, so the compositions are stable across themes, resizes and reloads.
  let seed;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const spread = () => random() + random() + random() - 1.5;

  function curve(t) {
    if (active === 1) {
      return [2.76 * cos(t), 1.28 * sin(2*t + .25), 1.15 * sin(3*t)];
    }
    if (active === 2) {
      const r = 2 + .33 * cos(t * 6);
      return [r * cos(t), r * sin(t), 1.42 * sin(6*t)];
    }
    return [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t) + .39, -1.07*sin(3*t)];
  }

  function build() {
    seed = 843 + active;
    const strands = 75;
    const count = 36000;
    for (let i = 0; i < resolution; i++) {
      const t = tau * i / resolution;
      const [x,y,z] = curve(t);
      const [u,v,w] = curve(t + .0001);
      const dx = u-x, dy = v-y, dz = w-z;
      const len = hypot(dx,dy,dz);
      const nx = dy / hypot(dx,dy), ny = -dx / hypot(dx,dy);
      const radius = active === 0 ? .48 + .19 * cos(t * 3 + 1) : .64 + .22 * cos(t * 4);
      steps[i] = { x,y,z, nx,ny, bx:-ny*dz/len, by:nx*dz/len,
        bz: (ny*dx-nx*dy)/len, radius, t };
    }

    function point(i, angle, distance, jitter) {
      const p = steps[i];
      const a = angle + 2*p.t + .45*sin(3*p.t);
      const r = p.radius * distance * (1 + .17 * cos(3*a - 2*p.t));
      const n = r * cos(a), b = r * sin(a);
      return [p.x + p.nx*n + p.bx*b + spread()*jitter,
        p.y + p.ny*n + p.by*b + spread()*jitter,
        p.z + p.bz*b + spread()*jitter];
    }

    lines = [];
    for (let n = 0; n < strands; n++) {
      const distance = n < 6 ? 1.2 + n*.11 : .79 + .28*random();
      const angle = n * tau / strands + .21;
      const line = new Float32Array(resolution * 3);
      for (let i = 0; i < resolution; i++) line.set(point(i, angle, distance, 0), 3*i);
      lines.push(line);
    }

    dots = new Float32Array(count * 5);
    for (let i=0; i<count; i++) {
      const soft = i < count * .32;
      const j = Math.floor(random()*resolution);
      const p = point(j, random()*tau, soft ? 1+spread()*1.5 : 1+spread()*.18, soft ? .26 : .033);
      const k = i*5;
      dots.set(p,k);
      dots[k+3] = .58 + random()**4 * .86 + (random() > .998 ? 1.18 : 0);
      dots[k+4] = (soft ? .32 : .92) * (.4 + .6*random());
    }
  }

  // Low-resolution light scatter keeps the thin strands legible at small sizes.
  const bloom = document.createElement('canvas');
  bloom.width = bloom.height = 160;
  const light = bloom.getContext('2d');
  function draw() {
    const w = canvas.width, h = canvas.height, unit = Math.min(w,h) / 840;
    const dark = root.dataset.theme !== 'light';
    const scale = unit * 96;
    const a = -.03 + .26*sin(.27*time) + py*.21;
    const b = .15 + .36*sin(.22*time) + px*.31;
    const c = -.18 + .22*sin(.19*time);
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c);
    // The same orthogonal camera transform for the curves and the dust.
    const xx = cc*cb, xy = cc*sb*sa-sc*ca, xz = cc*sb*ca+sc*sa;
    const yx = sc*cb, yy = sc*sb*sa+cc*ca, yz = sc*sb*ca-cc*sa;
    const zx = -sb, zy = cb*sa, zz = cb*ca;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';

    for (let l = 0; l < lines.length; l++) {
      const line = lines[l];
      ctx.strokeStyle = dark ? (l<6 ? '#7db7ff' : '#397bff') : '#2149c7';
      ctx.lineWidth = unit * (l < 6 ? .9 : .75);
      ctx.globalAlpha = l < 6 ? .45 : .32;
      ctx.beginPath();
      for (let j=0; j<line.length; j+=3) {
        const x=line[j], y=line[j+1], z=line[j+2];
        const factor = scale * (1 + (zx*x+zy*y+zz*z)*.037);
        ctx.lineTo((xx*x+xy*y+xz*z)*factor, (yx*x+yy*y+yz*z)*factor);
      }
      ctx.closePath();
      ctx.stroke();
    }
    const colors = dark ? ['#1745fd','#3062ff','#498bff','#76adff','#b3dfff','#efffff'] :
      ['#798df9','#819bf7','#5981ff','#305df7','#0b40cb','#102393'];
    for (let i=0; i<dots.length; i+=5) {
      const x=dots[i], y=dots[i+1], z=dots[i+2];
      const depth = zx*x + zy*y + zz*z;
      const factor = scale * (1+depth*.037);
      const radius = dots[i+3] * unit * (1.25 + .17*depth);
      const alpha = Math.min(1,dots[i+4]*(1.1 + depth*.26));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors[Math.min(5, Math.max(0, Math.floor(2.6 + depth*1.4 + dots[i+3]*.35)))];
      ctx.fillRect((xx*x+xy*y+xz*z)*factor,(yx*x+yy*y+yz*z)*factor,radius,radius);
    }
    if (dark) {
      light.clearRect(0,0,160,160);
      light.drawImage(canvas,0,0,160,160);
      ctx.globalAlpha = .63;
      ctx.drawImage(bloom,-w/2,-h/2,w,h);
    }
    ctx.restore();
  }

  function resize() {
    const size = Math.min(1600,Math.round(canvas.clientWidth * Math.min(devicePixelRatio,2)));
    if (!size) return;
    canvas.width = canvas.height = size;
    draw();
  }
  function tick(now) {
    if (!last) last = now;
    if (now - last >= 1000/30 - 1) {
      time += Math.min(.08, (now-last)/1000);
      last = now;
      px += (mx-px) * .07;
      py += (my-py) * .07;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    const run = onscreen && !paused && !document.hidden;
    if (run && frame === null) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
    pause.setAttribute('aria-pressed', String(paused));
  }
  function change(delta) {
    active = (active + delta + figures.length) % figures.length;
    controls.querySelector('output').textContent = '0' + (active + 1) + ' / ' + figures[active];
    time = 0;
    build();
    draw();
    if (!reduced.matches) {
      canvas.animate([{opacity:.45, transform:'scale(.97)'},{opacity:1, transform:'scale(1)'}],{duration:500,easing:'ease-out'});
    }
  }

  build();
  resize();
  canvas.classList.add('painted');
  controls.hidden = false;
  pause.addEventListener('click', () => { paused = !paused; sync(); });
  controls.querySelector('.prev').addEventListener('click', () => change(-1));
  controls.querySelector('.next').addEventListener('click', () => change(1));
  const scene = canvas.closest('.hero');
  scene.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const box = scene.getBoundingClientRect();
    mx = (e.clientX-box.left)/box.width*2 - 1;
    my = (e.clientY-box.top)/box.height*2 - 1;
  });
  scene.addEventListener('pointerleave', () => { mx = my = 0; });
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(draw).observe(root, { attributes:true, attributeFilter:['data-theme'] });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    sync();
  }).observe(canvas);
  sync();
})();
