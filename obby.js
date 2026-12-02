/* Cozy ASMR obby: ice kitchen → giant keyboard → pink sweets → heart.
   Needs three.js r128. Usage: ObbyGame.start({ keys, message, onWin, onClose }) */
(() => {
  const ObbyGame = (window.ObbyGame = {});
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ======================================================================
     SOUND DESIGN — every surface is synthesized sample-by-sample into
     dense, bright ASMR textures (crackle, crunch, squelch, clack).
     ====================================================================== */
  function makeSfx(SR) {
    const N = s => Math.max(1, Math.floor(s * SR));
    const noise = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; };
    function lp(a, fc) { const k = Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < a.length; i++) { y = (1 - k) * a[i] + k * y; a[i] = y; } return a; }
    function hp(a, fc) { const k = Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < a.length; i++) { y = (1 - k) * a[i] + k * y; a[i] = a[i] - y; } return a; }
    function svf(src, fFn, Q) { // time-varying resonant bandpass (wet / squelchy)
      const out = new Float32Array(src.length), q = 1 / Q; let low = 0, band = 0;
      for (let i = 0; i < src.length; i++) {
        const f = 2 * Math.sin(Math.PI * Math.min(fFn(i / SR), SR / 6.5) / SR);
        low += f * band; const high = src[i] - low - q * band; band += f * high; out[i] = band;
      }
      return out;
    }
    function add(dst, src, amp = 1, at = 0) { const o = N(at); for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * amp; }
    function env(a, atk, dec) { for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] *= Math.min(1, t / atk) * Math.exp(-t / dec); } return a; }
    // crackle: lots of tiny decaying noise ticks (wax, ice, crunch, sprinkles)
    function crackle(len, rate, lmin, lmax, envFn, bright) {
      const a = new Float32Array(N(len)), n = Math.floor(rate * len);
      for (let k = 0; k < n; k++) {
        const x = Math.pow(Math.random(), 1.6), i0 = N(x * len), L = Math.floor(rnd(lmin, lmax)), amp = Math.pow(Math.random(), 1.8) * envFn(x);
        const sgn = Math.random() < .5 ? -1 : 1;
        for (let j = 0; j < L && i0 + j < a.length; j++) a[i0 + j] += amp * (j === 0 ? sgn : (Math.random() * 2 - 1)) * Math.exp(-j / (L * .28));
      }
      return bright ? hp(a, bright) : a;
    }
    function tone(len, f0, f1, dec, amp = 1, type = 'sine') {
      const a = new Float32Array(N(len)); let ph = 0;
      for (let i = 0; i < a.length; i++) {
        const t = i / SR, f = f1 ? f0 * Math.pow(f1 / f0, Math.min(1, t / len)) : f0;
        ph += 2 * Math.PI * f / SR;
        const w = type === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : Math.sin(ph);
        a[i] = w * amp * Math.min(1, t / .002) * Math.exp(-t / dec);
      }
      return a;
    }
    function bubble(f, len = .035) { return tone(len, f, f * 1.9, len * .5); }
    const norm = (a, peak = .95) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a; };

    const R = {
      wax() { // waxed butter: dense crackling wax paper + soft buttery squish
        const d = .5, o = new Float32Array(N(d));
        add(o, crackle(.45, 520, 5, 38, x => Math.exp(-x * 3), 1900), 1);
        add(o, crackle(.3, 120, 30, 90, x => Math.exp(-x * 4), 900), .35);
        add(o, env(svf(noise(N(.3)), t => 300 + 1100 * t / .3, 2.2), .01, .09), .5);
        add(o, tone(.1, 140, 80, .04), .45);
        return norm(o);
      },
      gummy() { // wet crispy squelch
        const d = .42, o = new Float32Array(N(d));
        add(o, env(svf(noise(N(.4)), t => 500 + 1800 * Math.sin(Math.PI * Math.min(1, t / .2)), 2.6), .006, .09), .55);
        add(o, crackle(.35, 480, 6, 45, x => Math.exp(-x * 4), 2400), 1);
        add(o, lp(crackle(.3, 160, 40, 140, x => Math.exp(-x * 5), 600), 3000), .45);
        add(o, tone(.12, 170, 85, .045), .55);
        return norm(o);
      },
      knit() { // sponge / fluffy cube: long crinkly rustle
        const d = .6, o = new Float32Array(N(d));
        add(o, lp(crackle(.55, 900, 35, 220, x => Math.sin(Math.PI * Math.min(1, x * 3)) * Math.exp(-x * 2.4), 1100), 9000), 1);
        add(o, env(svf(noise(N(.4)), t => 900, .8), .03, .12), .35);
        add(o, tone(.1, 110, 70, .05), .35);
        return norm(o);
      },
      marsh() { // soft foamy squish
        const d = .5, o = new Float32Array(N(d));
        add(o, env(svf(noise(N(.45)), t => t < .15 ? 280 + 5000 * t : 1030 - 1500 * (t - .15), 3), .03, .13), 1);
        add(o, lp(crackle(.4, 160, 20, 90, x => Math.exp(-x * 3), 1800), 6000), .4);
        add(o, tone(.12, 100, 65, .06), .45);
        return norm(o);
      },
      jelly() { // slime squelch + bubbly pops + wobble
        const d = .65, o = new Float32Array(N(d));
        add(o, env(svf(noise(N(.6)), t => 620 + 480 * Math.sin(2 * Math.PI * 8.5 * t) + 900 * Math.exp(-t * 6), 4.5), .005, .16), 1);
        add(o, lp(crackle(.4, 260, 20, 90, x => Math.exp(-x * 4), 1200), 7000), .5);
        for (let k = 0; k < 7; k++) add(o, bubble(rnd(700, 1900)), rnd(.25, .5), rnd(0, .4));
        add(o, tone(.14, 120, 70, .06), .5);
        return norm(o);
      },
      ice() { // crunchy ice + glassy ring
        const d = .4, o = new Float32Array(N(d));
        add(o, crackle(.32, 650, 3, 22, x => Math.exp(-x * 5), 3200), 1);
        [2650, 3920, 5310].forEach(f => add(o, tone(.25, f * rnd(.97, 1.03), 0, .07), rnd(.08, .16), rnd(0, .03)));
        add(o, tone(.06, 210, 120, .025), .35);
        return norm(o);
      },
      snow() { // packed snow crunch
        const d = .45, o = new Float32Array(N(d));
        add(o, lp(crackle(.4, 750, 30, 160, x => Math.exp(-x * 3.2), 700), 6500), 1);
        add(o, tone(.08, 120, 80, .04), .35);
        return norm(o);
      },
      cola() { // fizzy liquid plops + clink
        const d = .6, o = new Float32Array(N(d));
        for (let k = 0; k < 16; k++) add(o, bubble(rnd(420, 1500), rnd(.02, .045)), rnd(.3, .9), Math.pow(Math.random(), 1.5) * .5);
        add(o, crackle(.55, 1100, 2, 9, x => Math.exp(-x * 2.5), 6000), .35);
        add(o, tone(.25, 3100, 0, .08), .25, .02);
        return norm(o);
      },
      tray() { // plastic ice tray crack + tock
        const d = .32, o = new Float32Array(N(d));
        add(o, tone(.08, 820, 0, .03, 1, 'tri'), .6); add(o, tone(.08, 1430, 0, .02), .35);
        add(o, crackle(.25, 260, 8, 40, x => Math.exp(-x * 6), 2500), .8);
        add(o, tone(.06, 150, 100, .03), .4);
        return norm(o);
      },
      key() { // mechanical keyboard thock
        const d = .14, o = new Float32Array(N(d));
        add(o, hp(env(noise(N(.008)), .0002, .0018), 2500), 1);
        add(o, tone(.07, 200, 125, .025), .75);
        add(o, lp(env(noise(N(.02)), .0003, .004), 2600), .55, .004);
        add(o, tone(.05, 3300, 0, .012), .05, .002);
        return norm(o);
      },
      space() { // spacebar: deeper + stabilizer rattle
        const d = .22, o = new Float32Array(N(d));
        add(o, tone(.12, 145, 92, .045), .9);
        add(o, hp(env(noise(N(.012)), .0002, .0025), 1800), .9);
        [.012, .026, .043].forEach(t => add(o, hp(env(noise(N(.004)), .0001, .0008), 3200), .3, t));
        return norm(o);
      },
      stone() { // cracking candy stone
        const d = .36, o = new Float32Array(N(d));
        add(o, lp(crackle(.32, 420, 14, 70, x => Math.exp(-x * 5), 1500), 7000), 1);
        add(o, tone(.08, 190, 100, .035), .5);
        return norm(o);
      },
      sprinkle() { // rattling sugar sprinkles
        const d = .45, o = new Float32Array(N(d));
        add(o, crackle(.4, 300, 3, 12, x => Math.exp(-x * 4), 4500), 1);
        for (let k = 0; k < 9; k++) add(o, tone(.03, rnd(5000, 8200), 0, .008), .1, rnd(0, .3));
        return norm(o);
      },
      cushion() { // puffy pillow + fabric
        const d = .5, o = new Float32Array(N(d));
        add(o, env(svf(noise(N(.45)), t => 380 + 700 * Math.exp(-t * 6), 1), .02, .12), 1);
        add(o, lp(crackle(.4, 320, 30, 120, x => Math.exp(-x * 3), 2000), 7000), .3);
        add(o, tone(.12, 90, 60, .05), .55);
        return norm(o);
      },
      flake() { // crystal snowflake chime
        const d = .9, o = new Float32Array(N(d)), sc = [1568, 1760, 2093, 2349, 2637, 3136];
        add(o, crackle(.2, 260, 3, 14, x => Math.exp(-x * 8), 5000), .5);
        add(o, tone(.8, sc[(Math.random() * 6) | 0], 0, .22), .4);
        add(o, tone(.8, sc[(Math.random() * 6) | 0] * 2, 0, .16), .2, .05);
        return norm(o, .8);
      },
      tile() { // ceramic tap
        const d = .16, o = new Float32Array(N(d));
        add(o, hp(env(noise(N(.006)), .0001, .0012), 4000), .8);
        add(o, tone(.1, 2100, 0, .03), .3);
        add(o, tone(.05, 220, 150, .02), .45);
        return norm(o);
      }
    };
    return R;
  }

  ObbyGame.start = function (opts = {}) {
    const T = window.THREE;
    const TOUCH = matchMedia('(pointer: coarse)').matches;

    /* =================== DOM =================== */
    const root = document.createElement('div');
    root.className = 'obby';
    root.innerHTML = `
      <canvas class="ob-cv"></canvas>
      <div class="ob-top">
        <div class="ob-zone"></div>
        <div class="ob-progress"><div class="ob-progress-fill"></div><span>💗</span></div>
        <button class="ob-btn ob-mute" type="button" aria-label="Sound on or off">🔊</button>
        <button class="ob-btn ob-x" type="button" aria-label="Close">×</button>
      </div>
      <div class="ob-cp"></div>
      <div class="ob-hint">${TOUCH ? 'drag on the left to move · tap the right side to jump' : 'WASD / arrows to move · space to jump'}</div>
      <div class="ob-stick"${TOUCH ? '' : ' hidden'}><div class="ob-knob"></div></div>
      <div class="ob-jump"${TOUCH ? '' : ' hidden'}>jump</div>
      <div class="ob-toast"></div>
      <div class="ob-fade"></div>
      <div class="ob-win" hidden><div class="ob-win-card"><div class="ob-win-heart">💗</div><p class="hand"></p><button class="btn" type="button">back to my gifts</button></div></div>`;
    document.body.appendChild(root);
    const q = s => root.querySelector(s);
    const cv = q('.ob-cv');

    /* =================== three =================== */
    const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 220);
    function resize() {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.fov = w < h ? 70 : 55; camera.updateProjectionMatrix();
    }
    resize(); addEventListener('resize', resize);

    scene.add(new T.HemisphereLight(0xffffff, 0xbfaec8, 0.85));
    const sun = new T.DirectionalLight(0xffffff, 0.6); sun.position.set(3, 10, 4); scene.add(sun);

    const bg = new T.Color(0xbdeef5);
    scene.background = bg; scene.fog = new T.Fog(bg, 18, 60);

    /* =================== textures =================== */
    const texCache = {};
    function ctex(key, w, h, draw) {
      if (key && texCache[key]) return texCache[key];
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.anisotropy = 4;
      if (key) texCache[key] = t;
      return t;
    }
    const rr = (x, X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
    function tilesTex(a, b, n, grout = 'rgba(255,255,255,.55)') {
      const t = ctex(null, 256, 256, (x, w) => {
        const s = w / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s); }
        x.strokeStyle = grout; x.lineWidth = 3;
        for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, w); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    }
    function cracksDraw(x, w, h, color) {
      x.strokeStyle = color; x.lineWidth = 3;
      for (let k = 0; k < 9; k++) {
        let px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < 4; s++) { px += rnd(-60, 60); py += rnd(-60, 60); x.lineTo(px, py); }
        x.stroke();
      }
    }
    function textTex(key, text, w, h, bgc, fg, size, opt = {}) {
      return ctex(key, w, h, (x) => {
        x.fillStyle = bgc; x.fillRect(0, 0, w, h);
        if (opt.dots) for (let k = 0; k < opt.dots.n; k++) { x.fillStyle = opt.dots.c[k % opt.dots.c.length]; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, rnd(3, 7), 0, 7); x.fill(); }
        x.save(); x.translate(w / 2, h / 2); if (opt.rot) x.rotate(opt.rot);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = `800 ${size}px Quicksand, Arial, sans-serif`; x.fillText(text, 0, 0);
        x.restore();
      });
    }
    const sunTex = (color, glow) => ctex('sun' + color, 256, 256, (x, w) => {
      x.clearRect(0, 0, w, w); x.translate(w / 2, w / 2);
      if (glow) { const g = x.createRadialGradient(0, 0, 10, 0, 0, 128); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); }
      x.strokeStyle = color; x.fillStyle = color; x.lineWidth = 13; x.lineJoin = 'round';
      x.beginPath(); x.arc(0, 0, 44, 0, 7); x.stroke();
      for (let k = 0; k < 9; k++) {
        x.save(); x.rotate(k / 9 * Math.PI * 2);
        x.beginPath(); x.moveTo(-9, -48); x.quadraticCurveTo(12, -80, 4, -118); x.quadraticCurveTo(22, -78, 9, -48); x.closePath(); x.fill();
        x.restore();
      }
    });
    const keyTex = (ch, cap, ink) => ctex('k' + ch + cap, 128, 128, (x, w) => {
      x.fillStyle = cap; x.fillRect(0, 0, w, w);
      x.fillStyle = 'rgba(255,255,255,.18)'; rr(x, 12, 12, w - 24, w - 24, 16); x.fill();
      x.fillStyle = ink; x.font = '800 66px Quicksand, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w / 2, w / 2 + 4);
    });
    const trayTex = ctex('tray', 256, 512, (x, w, h) => {
      x.fillStyle = '#cfe6ee'; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        const X = 18 + c * 118, Y = 18 + r * 122;
        const g = x.createLinearGradient(X, Y, X, Y + 104); g.addColorStop(0, '#9fc9d8'); g.addColorStop(1, '#e4f4f8');
        x.fillStyle = g; rr(x, X, Y, 102, 104, 14); x.fill();
        if ((r + c) % 3 !== 1) { x.fillStyle = 'rgba(255,255,255,.75)'; rr(x, X + 16, Y + 16, 70, 72, 10); x.fill(); x.fillStyle = 'rgba(190,235,248,.9)'; rr(x, X + 24, Y + 24, 54, 56, 8); x.fill(); }
      }
    });
    const speckTex = (key, base, cols) => ctex(key, 256, 256, (x, w) => {
      x.fillStyle = base; x.fillRect(0, 0, w, w);
      for (let k = 0; k < 2600; k++) { x.fillStyle = cols[k % cols.length]; x.fillRect(Math.random() * w, Math.random() * w, rnd(1, 4), rnd(1, 4)); }
    });
    const keyboardFloorTex = (() => {
      const t = ctex('kbfloor', 512, 512, (x, w) => {
        x.fillStyle = '#5a3d29'; x.fillRect(0, 0, w, w);
        const caps = ['#efe3cc', '#d8bf98', '#a47b55', '#f6efe2'], L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
          x.fillStyle = caps[(r * 7 + c * 3) % 4]; rr(x, c * 42 + 4, r * 42 + 4, 34, 34, 6); x.fill();
          x.fillStyle = '#3b2a1c'; x.font = '700 18px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L[(r * 12 + c) % 26], c * 42 + 21, r * 42 + 22);
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    })();

    // ---- waxed surfaces that crack (Voronoi cells) where you step, like the videos ----
    const edgeCache = {};
    function voronoiEdges(key, w, h, n, color, thick) {
      if (edgeCache[key]) return edgeCache[key];
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
      const sx = [], sy = [];
      for (let k = 0; k < n; k++) { sx.push(Math.random() * w); sy.push(Math.random() * h); }
      const [r, g, b] = color;
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
        let d1 = 1e9, d2 = 1e9;
        for (let k = 0; k < n; k++) { const dd = (X - sx[k]) ** 2 + (y - sy[k]) ** 2; if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
        const e = Math.sqrt(d2) - Math.sqrt(d1);
        if (e < thick) { const i = (y * w + X) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * Math.min(1, (thick - e) / 1.2); }
      }
      x.putImageData(img, 0, 0);
      return (edgeCache[key] = c);
    }
    function crackSurface(o) { // o: {W,H,drawBase, edgeKey, edgeColor, cells}
      const c = document.createElement('canvas'); c.width = o.W; c.height = o.H;
      const x = c.getContext('2d'); o.drawBase(x, o.W, o.H);
      const edges = voronoiEdges(o.edgeKey, o.W >> 1, o.H >> 1, o.cells || 34, o.edgeColor, 1.6);
      const tex = new T.CanvasTexture(c); tex.anisotropy = 4;
      return { tex, x, edges, W: o.W, H: o.H };
    }
    function drawButterLabel(x, w, h, bgc, fg, rotate) {
      x.fillStyle = bgc; x.fillRect(0, 0, w, h);
      const sheen = x.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, 'rgba(255,255,255,.25)'); sheen.addColorStop(.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,.18)');
      x.fillStyle = sheen; x.fillRect(0, 0, w, h);
      x.save(); x.translate(w / 2, h / 2); if (rotate) x.rotate(-Math.PI / 2);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '800 74px Quicksand, Arial, sans-serif'; x.fillText('BUTTER', 0, -6);
      x.font = '700 24px Quicksand, Arial, sans-serif'; x.fillText('salted · 4 oz', 0, 44);
      x.restore();
    }

    const lam = (o) => new T.MeshLambertMaterial(o);
    const phong = (o) => new T.MeshPhongMaterial({ shininess: 60, specular: 0x555555, ...o });
    const sideTop = (side, top) => [side, side, top, side, side, side];

    function roundedBoxGeo(w, h, d, b = .12) {
      const iw = w - 2 * b, id = d - 2 * b, r = Math.min(iw, id) * .18;
      const s = new T.Shape(), x0 = -iw / 2, y0 = -id / 2;
      s.moveTo(x0 + r, y0); s.lineTo(x0 + iw - r, y0); s.quadraticCurveTo(x0 + iw, y0, x0 + iw, y0 + r);
      s.lineTo(x0 + iw, y0 + id - r); s.quadraticCurveTo(x0 + iw, y0 + id, x0 + iw - r, y0 + id);
      s.lineTo(x0 + r, y0 + id); s.quadraticCurveTo(x0, y0 + id, x0, y0 + id - r);
      s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 6 });
      g.center(); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, -p.getZ(i) / d + .5);
      return g;
    }

    /* =================== platforms =================== */
    // squishy: how much it squashes (0..1) · bulge: sideways swelling · lean: tilts toward your feet
    const plats = [], keyCaps = [], spinners = [], swingers = [];
    let cursorZ = 0, cpCount = 0, lastTop = 0;
    function solid(mesh, x, top, z, hx, hy, hz, o = {}) {
      mesh.position.set(x, top - hy, z); scene.add(mesh);
      const p = { mesh, pos: mesh.position, base: mesh.position.clone(), half: new T.Vector3(hx, hy, hz), h0: hy, bottom: top - 2 * hy, delta: new T.Vector3(),
        sq: 0, sqv: 0, lx: 0, lz: 0, bulge: 1.1, lean: 0, stiff: 170, damp: 5.5, ...o };
      plats.push(p); return p;
    }
    const next = (gap, d) => { const z = cursorZ - gap - d / 2; cursorZ = z - d / 2; return z; };
    const T_ = (top) => (lastTop = top);

    const THEME = {
      ice: { tileA: '#a9e3ef', tileB: '#e8f9fc', cushion: 0xbfeef7 },
      key: { tileA: '#e2d2b6', tileB: '#f5ecdc', cushion: 0xc9a87c },
      pink: { tileA: '#ffc2d6', tileB: '#fff0f5', cushion: 0xff7aa6 }
    };
    function tileBlock(x, top, z, w, d, theme, o = {}) {
      const tt = tilesTex(THEME[theme].tileA, THEME[theme].tileB, 4); tt.repeat.set(w / 2, d / 2);
      const st = tilesTex(THEME[theme].tileA, THEME[theme].tileB, 4); st.repeat.set(w / 2, .5);
      return solid(new T.Mesh(new T.BoxGeometry(w, 1, d), sideTop(lam({ map: st }), lam({ map: tt }))), x, top, z, w / 2, .5, d / 2, { sound: 'tile', ...o });
    }
    function checkpoint(theme, gap, x = 0) {
      const d = 3, z = next(gap, d), top = lastTop + .2, idx = ++cpCount;
      const block = tileBlock(x, top, z, 3, d, theme, { checkpoint: idx });
      const cush = solid(new T.Mesh(roundedBoxGeo(1.9, .4, 1.9, .14), phong({ color: THEME[theme].cushion, shininess: 20 })), x, top + .38, z, .95, .2, .95,
        { sound: 'cushion', checkpoint: idx, squishy: .75, bulge: 1.3, lean: .12, stiff: 150, damp: 5 });
      const decal = new T.Mesh(new T.PlaneGeometry(1.75, 1.75), new T.MeshBasicMaterial({ map: sunTex('#14090f'), transparent: true, depthWrite: false }));
      decal.rotation.x = -Math.PI / 2; decal.position.y = .21; cush.mesh.add(decal);
      block.decal = cush.decal = decal; block.partner = cush; cush.partner = block;
      lastTop = top + .38;
      return block;
    }

    /* ---------- ICE KITCHEN ---------- */
    tileBlock(0, 0, 0, 4, 4, 'ice'); cursorZ = -2;
    function tray(x, top, gap) {
      const z = next(gap, 3);
      solid(new T.Mesh(new T.BoxGeometry(1.8, .5, 3), sideTop(phong({ color: 0xc4dfe8 }), phong({ map: trayTex }))), x, T_(top), z, .9, .25, 1.5,
        { sound: 'tray', squishy: .22, bulge: .4, lean: .1, stiff: 260, damp: 7, fx: 'ice' });
    }
    function cola(x, top, gap) {
      const z = next(gap, 1.8), h = 5, g = new T.Group();
      g.add(new T.Mesh(new T.CylinderGeometry(.92, .8, h, 32, 1, true), phong({ color: 0xffffff, transparent: true, opacity: .35, side: T.DoubleSide })));
      const liquid = new T.Mesh(new T.CylinderGeometry(.86, .76, h - .1, 32), phong({ color: 0x5a2a1a })); liquid.position.y = -.05; g.add(liquid);
      const cubes = new T.Group(); cubes.position.y = h / 2 - .06; g.add(cubes);
      for (let k = 0; k < 5; k++) {
        const c = new T.Mesh(new T.BoxGeometry(.36, .3, .36), phong({ color: 0xe8fbff, transparent: true, opacity: .8 }));
        const a = k * 1.3, r = k ? .48 : 0; c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); c.rotation.y = a; cubes.add(c);
      }
      const straw = new T.Mesh(new T.CylinderGeometry(.06, .06, 2.4, 8), lam({ color: 0xff6f9c })); straw.position.set(.55, h / 2 + .8, -.2); straw.rotation.z = -.3; g.add(straw);
      solid(g, x, T_(top), z, .68, h / 2, .68, { sound: 'cola', fx: 'cola', bob: cubes });
    }
    function gummy(x, top, gap) {
      const z = next(gap, 2.6), prof = (pts) => pts.map(([r, y]) => new T.Vector2(r, y));
      const body = new T.Mesh(new T.LatheGeometry(prof([[0, 0], [.6, 0], [.66, .15], [.66, 1.1], [.56, 1.45], [0, 1.45]]), 28), phong({ color: 0x8a4a24, emissive: 0x2a0d00, shininess: 90 }));
      const cap = new T.Mesh(new T.LatheGeometry(prof([[0, 1.4], [.56, 1.4], [.38, 1.75], [.33, 2.15], [.4, 2.3], [0, 2.35]]), 28), phong({ color: 0xc9e85a, emissive: 0x2a3300, shininess: 90 }));
      const inner = new T.Group(); inner.add(body, cap); inner.rotation.x = -Math.PI / 2; inner.position.z = 1.17;
      const g = new T.Group(); g.add(inner);
      solid(g, x, T_(top), z, .55, .66, 1.25, { sound: 'gummy', squishy: .8, bulge: 1.4, lean: .22, stiff: 120, damp: 3.5, fx: 'gummy' });
    }
    function flake(x, top, gap) {
      const z = next(gap, 2.2), g = new T.Group(), m = phong({ color: 0x6fe3f2, emissive: 0x1b6f7c });
      for (let k = 0; k < 6; k++) {
        const arm = new T.Group(); arm.rotation.y = k * Math.PI / 3;
        const a = new T.Mesh(new T.BoxGeometry(.26, .16, 1.2), m); a.position.z = .6; arm.add(a);
        [[.55, .35], [.85, .25]].forEach(([d, l]) => [-1, 1].forEach(s => { const b = new T.Mesh(new T.BoxGeometry(.12, .14, l), m); b.position.set(s * l * .35, 0, d); b.rotation.y = s * .8; arm.add(b); }));
        g.add(arm);
      }
      g.add(new T.Mesh(new T.CylinderGeometry(.38, .38, .17, 6), m));
      spinners.push(solid(g, x, T_(top), z, .8, .08, .8, { sound: 'flake', squishy: .5, bulge: 1.6, stiff: 140, damp: 4, fx: 'ice' }));
    }
    function waxButter(x, top, gap, o) {
      // o: {across, move, ice}
      const across = !!o.across, d = across ? 1.2 : (o.ice ? 3.2 : 3.4), w = across ? 2.8 : (o.ice ? 1.25 : 1.2), z = next(gap, d);
      const W = across ? 640 : 256, H = across ? 256 : 640;
      const bgc = o.ice ? '#eefafd' : '#ff4f8a', fg = o.ice ? '#3cc0cf' : '#26307a';
      const surf = crackSurface({ W, H, drawBase: (x, w, h) => drawButterLabel(x, w, h, bgc, fg, !across), edgeKey: (o.ice ? 'ice' : 'pink') + W, edgeColor: o.ice ? [255, 255, 255] : [255, 178, 207], cells: 30 });
      const side = phong({ color: o.ice ? 0xdff4f9 : 0xff6f9c, shininess: 80, transparent: !!o.ice, opacity: o.ice ? .88 : 1 });
      const top_ = phong({ map: surf.tex, shininess: 80 });
      const p = solid(new T.Mesh(new T.BoxGeometry(w, .75, d), sideTop(side, top_)), x, T_(top), z, w / 2, .375, d / 2,
        { sound: 'wax', squishy: .35, bulge: .35, lean: .2, stiff: 180, damp: 5, fx: o.ice ? 'ice' : 'butter', crack: surf, tw: w, td: d });
      if (o.move) p.move = (p, t) => { p.pos.x = p.base.x + Math.sin(t * 1.0) * o.move; };
      return p;
    }
    const snowMat = () => lam({ map: speckTex('snow', '#f4fbfd', ['#e2f1f6', '#ffffff', '#d5eaf1']) });
    function snowball(x, top, gap) {
      const z = next(gap, 2);
      solid(new T.Mesh(new T.SphereGeometry(1, 28, 20), snowMat()), x, T_(top), z, .55, 1, .55, { sound: 'snow', squishy: .45, bulge: 1.1, lean: .15, stiff: 150, damp: 6, fx: 'snow' });
    }
    function snowman(x, top, gap) {
      const z = next(gap, 1.6), g = new T.Group(), snow = snowMat(), H = 3.4;
      const b1 = new T.Mesh(new T.SphereGeometry(.85, 24, 18), snow); b1.position.y = -H / 2 + .8;
      const b2 = new T.Mesh(new T.SphereGeometry(.62, 24, 18), snow); b2.position.y = -H / 2 + 1.95;
      const b3 = new T.Mesh(new T.SphereGeometry(.5, 24, 18), snow); b3.position.y = H / 2 - .5;
      const nose = new T.Mesh(new T.ConeGeometry(.08, .45, 10), lam({ color: 0xff9a3c })); nose.rotation.x = Math.PI / 2; nose.position.set(0, H / 2 - .52, .55);
      const scarf = new T.Mesh(new T.TorusGeometry(.48, .1, 8, 24), lam({ color: 0xff7aa6 })); scarf.rotation.x = Math.PI / 2; scarf.position.y = H / 2 - .95;
      [-1, 1].forEach(s => {
        const e = new T.Mesh(new T.SphereGeometry(.05, 8, 6), lam({ color: 0x222222 })); e.position.set(s * .17, H / 2 - .38, .45); g.add(e);
        const arm = new T.Mesh(new T.CylinderGeometry(.04, .04, 1, 6), lam({ color: 0x6b4428 })); arm.position.set(s * .9, -H / 2 + 2.05, 0); arm.rotation.z = s * 1.1; g.add(arm);
      });
      g.add(b1, b2, b3, nose, scarf);
      solid(g, x, T_(top), z, .42, H / 2, .42, { sound: 'snow', squishy: .2, bulge: .9, lean: .3, stiff: 110, damp: 3, fx: 'snow' });
    }

    tray(.3, .2, 1.0);
    cola(-.4, .5, 1.0);
    tray(.4, .7, 1.0);
    checkpoint('ice', 1.0);
    gummy(.5, lastTop + .05, 1.0);
    flake(-.3, lastTop + .2, 1.1);
    waxButter(.2, lastTop + .2, 1.0, { ice: true });
    checkpoint('ice', 1.0);
    snowball(.4, lastTop + .05, 1.0);
    snowman(-.3, lastTop + .3, 1.1);
    cola(.4, lastTop + .1, 1.1);
    checkpoint('ice', 1.0);
    const ICE_END = cursorZ - .5;

    /* ---------- GIANT KEYBOARD ---------- */
    const CAPS = [['#f1e6d2', '#3b2a1c'], ['#d8bf98', '#3b2a1c'], ['#8a6142', '#f6efe2'], ['#fbf6ec', '#5a3d29']];
    const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    function keyStrip(x, top, gap, len) {
      const z = next(gap, len), g = new T.Group();
      const base = new T.Mesh(new T.BoxGeometry(2, .5, len), lam({ color: 0x4a2f1f })); base.position.y = -.1; g.add(base);
      const rows = Math.floor(len / .95);
      for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) {
        const [cap, ink] = CAPS[(r * 3 + c * 5 + Math.floor(Math.random() * 2)) % 4];
        const kc = new T.Mesh(new T.BoxGeometry(.84, .34, .84), sideTop(phong({ color: cap, shininess: 30 }), phong({ map: keyTex(ABC[Math.floor(Math.random() * 26)], cap, ink), shininess: 30 })));
        kc.position.set(c ? .47 : -.47, .18, -len / 2 + .5 + r * (len - 1) / Math.max(1, rows - 1));
        kc.userData.baseY = kc.position.y; kc.userData.dip = 0; g.add(kc); keyCaps.push(kc);
      }
      solid(g, x, T_(top), z, 1, .35, len / 2, { sound: 'key', keyed: true });
    }
    function bigKey(x, top, gap, ch, k) {
      const z = next(gap, 1.4), [cap, ink] = CAPS[k % 4];
      const m = new T.Mesh(new T.BoxGeometry(1.4, .8, 1.4), sideTop(phong({ color: cap, shininess: 30 }), phong({ map: keyTex(ch, cap, ink), shininess: 30 })));
      solid(m, x, T_(top), z, .7, .4, .7, { sound: 'key', squishy: .55, bulge: 0, lean: .05, stiff: 420, damp: 14 });
    }
    function spaceBar(x, top, gap, k) {
      const z = next(gap, 1.0), [cap, ink] = k % 2 ? ['#8a6142', '#f6efe2'] : ['#f1e6d2', '#3b2a1c'];
      const m = new T.Mesh(new T.BoxGeometry(3.4, .45, 1.0), sideTop(phong({ color: cap, shininess: 30 }), phong({ map: textTex('space' + k % 2, 'SPACE', 512, 150, cap, ink, 84), shininess: 30 })));
      solid(m, x, T_(top), z, 1.7, .225, .5, { sound: 'space', squishy: .6, bulge: 0, lean: .12, stiff: 380, damp: 12 });
    }
    function swingKey(top, gap) {
      const z = next(gap, 1.8), [cap, ink] = CAPS[2];
      const m = new T.Mesh(new T.BoxGeometry(1.8, .6, 1.8), sideTop(phong({ color: cap }), phong({ map: keyTex('♥', cap, ink) })));
      const p = solid(m, 0, T_(top), z, .9, .3, .9, { sound: 'key' });
      const ropeGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
      scene.add(new T.Line(ropeGeo, new T.LineBasicMaterial({ color: 0x3b2a1c })));
      const L = 6, pivot = new T.Vector3(0, p.base.y + L, z);
      p.move = (p, t) => { const a = .2 * Math.sin(t * 1.25); p.pos.x = pivot.x + Math.sin(a) * L; p.pos.y = pivot.y - Math.cos(a) * L; m.rotation.z = a; };
      p.rope = { ropeGeo, pivot }; swingers.push(p);
    }

    keyStrip(0, lastTop - .1, 1.1, 4);
    const letters = (opts.keys && opts.keys.length ? opts.keys : ['N', 'A', 'R', 'A']).slice(0, 6);
    letters.forEach((ch, k) => bigKey(k % 2 ? .6 : -.6, lastTop + (k < 3 ? .2 : 0), .8, ch, k));
    checkpoint('key', 1.0);
    [0, 1, 2, 3].forEach(k => spaceBar(0, lastTop + .3, .7, k));
    swingKey(lastTop + .1, 1.1);
    keyStrip(.3, lastTop + .2, 1.1, 5);
    checkpoint('key', 1.0);
    const KEY_END = cursorZ - .5;

    /* ---------- PINK SWEETS ---------- */
    function knit(x, top, gap) {
      const z = next(gap, 1.9);
      solid(new T.Mesh(roundedBoxGeo(1.9, 1.7, 1.9, .35), lam({ map: speckTex('knit', '#f59a86', ['#ff6f7d', '#ffd2b8', '#e8566a', '#ffb199', '#fff0e6']) })), x, T_(top), z, .95, .85, .95,
        { sound: 'knit', squishy: .85, bulge: 1.5, lean: .2, stiff: 110, damp: 3.2, fx: 'knit' });
    }
    function marsh(x, top, gap) {
      const z = next(gap, 1.7);
      solid(new T.Mesh(roundedBoxGeo(1.7, 1.5, 1.7, .45), phong({ color: 0xffc9d8, shininess: 15 })), x, T_(top), z, .85, .75, .85,
        { sound: 'marsh', squishy: .9, bulge: 1.5, lean: .22, stiff: 100, damp: 3, fx: 'marsh' });
    }
    function jelly(x, top, gap) {
      const z = next(gap, 1.9), g = new T.Group();
      g.add(new T.Mesh(roundedBoxGeo(1.9, 1.6, 1.9, .35), phong({ color: 0xff3d6e, emissive: 0x3a0010, transparent: true, opacity: .72, shininess: 120, specular: 0xffffff })));
      const pg = new T.BufferGeometry(), n = 60, arr = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { arr[k * 3] = rnd(-.75, .75); arr[k * 3 + 1] = rnd(-.6, .6); arr[k * 3 + 2] = rnd(-.75, .75); }
      pg.setAttribute('position', new T.BufferAttribute(arr, 3));
      g.add(new T.Points(pg, new T.PointsMaterial({ color: 0xffffff, size: .06 })));
      solid(g, x, T_(top), z, .95, .8, .95, { sound: 'jelly', squishy: .85, bulge: 1.5, lean: .25, stiff: 90, damp: 1.8, bouncy: true, fx: 'jelly' });
    }
    function stone(x, top, gap) {
      const z = next(gap, 2);
      const surf = crackSurface({ W: 256, H: 256, drawBase: (c, w) => { c.fillStyle = '#ffd6e2'; c.fillRect(0, 0, w, w); c.globalAlpha = .5; cracksDraw(c, w, w, '#ffe28a'); c.globalAlpha = 1; }, edgeKey: 'stone', edgeColor: [232, 90, 138], cells: 22 });
      const m = phong({ map: surf.tex });
      solid(new T.Mesh(new T.BoxGeometry(2, 1, 2), [phong({ color: 0xffc4d6 }), phong({ color: 0xffc4d6 }), m, m, phong({ color: 0xffc4d6 }), phong({ color: 0xffc4d6 })]), x, T_(top), z, 1, .5, 1,
        { sound: 'stone', squishy: .12, bulge: .3, lean: .08, stiff: 300, damp: 9, fx: 'stone', crack: surf, tw: 2, td: 2 });
    }
    function sprinkle(x, top, gap) {
      const z = next(gap, 3.4);
      const tt = textTex('spr', '', 256, 640, '#ffd9e5', '#fff', 10, { dots: { n: 260, c: ['#ff5c8a', '#ffffff', '#ff9fbf', '#c2185b', '#ffd36b'] } });
      solid(new T.Mesh(new T.BoxGeometry(1.3, .7, 3.4), sideTop(phong({ color: 0xffc1d4 }), phong({ map: tt }))), x, T_(top), z, .65, .35, 1.7,
        { sound: 'sprinkle', squishy: .35, bulge: .5, lean: .18, stiff: 170, damp: 5, fx: 'sprinkle' });
    }

    waxButter(-.3, lastTop + .1, 1.0, {});
    knit(.4, lastTop + .3, 1.1);
    marsh(-.3, lastTop + .2, 1.0);
    checkpoint('pink', 1.0);
    jelly(.3, lastTop + .1, 1.1);
    stone(-.2, lastTop + .4, 1.0);
    sprinkle(.3, lastTop + .2, 1.0);
    waxButter(0, lastTop + .2, 1.1, { across: true, move: 1.1 });
    checkpoint('pink', 1.1);
    const finalZ = next(1.1, 4), finalTop = lastTop + .2;
    const ftt = tilesTex('#ff9fbf', '#ffe6ef', 4); ftt.repeat.set(2, 2);
    solid(new T.Mesh(new T.BoxGeometry(4, 1, 4), sideTop(lam({ color: 0xffd0de }), lam({ map: ftt }))), 0, finalTop, finalZ, 2, .5, 2, { sound: 'tile', win: true });
    const TOTAL = -finalZ;

    const hs = new T.Shape();
    hs.moveTo(.5, .5); hs.bezierCurveTo(.5, .5, .4, 0, 0, 0); hs.bezierCurveTo(-.6, 0, -.6, .7, -.6, .7);
    hs.bezierCurveTo(-.6, 1.1, -.3, 1.54, .5, 1.9); hs.bezierCurveTo(1.2, 1.54, 1.6, 1.1, 1.6, .7);
    hs.bezierCurveTo(1.6, .7, 1.6, 0, 1, 0); hs.bezierCurveTo(.7, 0, .5, .5, .5, .5);
    const hg = new T.ExtrudeGeometry(hs, { depth: .4, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3 }); hg.center();
    const heart = new T.Mesh(hg, phong({ color: 0xff4f8b, emissive: 0x661030, shininess: 100 })); heart.rotation.z = Math.PI;
    const heartPivot = new T.Group(); heartPivot.add(heart); heartPivot.position.set(0, finalTop + 1.8, finalZ - .4); scene.add(heartPivot);

    /* =================== environment =================== */
    const ZONES = [
      { name: '❄️ ice kitchen', until: ICE_END, bg: new T.Color(0xbdeef5), music: .7 },
      { name: '⌨️ giant keyboard', until: KEY_END, bg: new T.Color(0xd9c3a0), music: .15 },
      { name: '🍓 pink sweets', until: -Infinity, bg: new T.Color(0xffd3e1), music: .7 }
    ];
    const spans = [[8, ICE_END], [ICE_END, KEY_END], [KEY_END, finalZ - 12]];
    const cloudTex = ctex('cloud', 128, 64, (x) => { const g = x.createRadialGradient(64, 32, 4, 64, 32, 60); g.addColorStop(0, 'rgba(255,250,240,.95)'); g.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); });
    spans.forEach(([z0, z1], i) => {
      const len = z0 - z1, cz = (z0 + z1) / 2;
      if (i === 1) {
        keyboardFloorTex.repeat.set(5, (len + 10) / 8);
        const fl = new T.Mesh(new T.PlaneGeometry(40, len + 10), lam({ map: keyboardFloorTex })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -6, cz); scene.add(fl);
        for (let k = 0; k < 14; k++) {
          const cl = new T.Mesh(new T.PlaneGeometry(rnd(6, 11), rnd(3, 5)), new T.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false }));
          cl.position.set(rnd(-14, 14), rnd(-4, 1), rnd(z1, z0)); cl.rotation.x = -Math.PI / 2.4; scene.add(cl);
        }
        return;
      }
      const th = i === 0 ? THEME.ice : THEME.pink;
      const ft = tilesTex(th.tileA, th.tileB, 8); ft.repeat.set(3, len / 8);
      const fl = new T.Mesh(new T.PlaneGeometry(22, len), lam({ map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, i === 0 ? -8 : -1, cz); scene.add(fl);
      [-1, 1].forEach(s => {
        const wt = tilesTex(th.tileA, th.tileB, 8); wt.repeat.set(len / 8, 4);
        const wall = new T.Mesh(new T.PlaneGeometry(len, 34), lam({ map: wt })); wall.rotation.y = s * -Math.PI / 2; wall.position.set(s * 9, 6, cz); scene.add(wall);
      });
    });
    const fallers = spans.map(([z0, z1], i) => {
      const n = 140, g = new T.BufferGeometry(), a = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { a[k * 3] = rnd(-8, 8); a[k * 3 + 1] = rnd(-6, 16); a[k * 3 + 2] = rnd(z1, z0); }
      g.setAttribute('position', new T.BufferAttribute(a, 3));
      const pts = new T.Points(g, new T.PointsMaterial({ color: [0xffffff, 0xfff3dc, 0xff8fb6][i], size: [.13, .07, .12][i], transparent: true, opacity: .85 }));
      scene.add(pts); return { pts, a, n, speed: [1.1, .25, .7][i] };
    });

    /* ---------- landing particles ---------- */
    const FX = {
      ice: [0xdff9ff, 0x9fe8f5, 0xffffff], snow: [0xffffff, 0xeaf6fa], cola: [0x5a2a1a, 0x8a4a24, 0xffffff], gummy: [0x8a4a24, 0xc9e85a],
      butter: [0xffb3cf, 0xffffff, 0xff4f8a], knit: [0xff6f7d, 0xffd2b8, 0xf59a86], marsh: [0xffffff, 0xffd6e2], jelly: [0xff3d6e, 0xff9fbf, 0xffffff],
      stone: [0xffd6e2, 0xffe28a, 0xe85a8a], sprinkle: [0xff5c8a, 0xffffff, 0xffd36b, 0xc2185b, 0x7ad7ff], cushion: [0xffffff, 0xffe9a8]
    };
    const fxMats = {}, partGeo = new T.BoxGeometry(.09, .09, .09), parts = [];
    for (let k = 0; k < 120; k++) { const m = new T.Mesh(partGeo, new T.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); parts.push({ m, v: new T.Vector3(), life: 0 }); }
    let partIdx = 0;
    function burstFx(kind, at, power) {
      const cols = FX[kind]; if (!cols) return;
      const n = Math.round(8 + 14 * power);
      for (let k = 0; k < n; k++) {
        const p = parts[partIdx = (partIdx + 1) % parts.length];
        const c = cols[k % cols.length]; p.m.material = fxMats[c] || (fxMats[c] = new T.MeshBasicMaterial({ color: c }));
        p.m.position.set(at.x + rnd(-.25, .25), at.y + .05, at.z + rnd(-.25, .25));
        const a = Math.random() * Math.PI * 2, s = rnd(1.2, 3.2) * (.6 + power * .6);
        p.v.set(Math.cos(a) * s, rnd(2, 5) * (.6 + power * .5), Math.sin(a) * s);
        p.life = rnd(.45, .8); p.m.visible = true; p.m.scale.setScalar(rnd(.7, 1.6)); p.m.rotation.set(rnd(0, 3), rnd(0, 3), 0);
      }
    }

    /* =================== player =================== */
    const PH = new T.Vector3(.3, .38, .3);
    const player = new T.Group(), bodyG = new T.Group(); player.add(bodyG); scene.add(player);
    const white = phong({ color: 0xfffbfb, shininess: 30, specular: 0x222222 }), pinkM = lam({ color: 0xffa3c0 }), black = new T.MeshBasicMaterial({ color: 0x2a1a22 });
    const body = new T.Mesh(new T.SphereGeometry(.4, 24, 18), white); body.scale.set(1, .92, 1); bodyG.add(body);
    const ears = [];
    [-1, 1].forEach(s => {
      const ear = new T.Group();
      const e = new T.Mesh(new T.SphereGeometry(.13, 14, 10), white); e.scale.set(.85, 2.3, .6);
      const inner = new T.Mesh(new T.SphereGeometry(.08, 10, 8), pinkM); inner.scale.set(.7, 2.4, .4); inner.position.z = -.06;
      ear.add(e, inner); ear.position.set(s * .17, .5, .02); ear.rotation.z = s * -.22; bodyG.add(ear); ears.push(ear);
      const eye = new T.Mesh(new T.SphereGeometry(.045, 10, 8), black); eye.position.set(s * .14, .07, -.37); bodyG.add(eye);
      const cheek = new T.Mesh(new T.SphereGeometry(.06, 10, 8), pinkM); cheek.scale.set(1, .6, .4); cheek.position.set(s * .24, -.04, -.32); bodyG.add(cheek);
    });
    const tail = new T.Mesh(new T.SphereGeometry(.1, 10, 8), white); tail.position.set(0, -.12, .4); bodyG.add(tail);
    const shadow = new T.Mesh(new T.CircleGeometry(.36, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

    /* =================== audio =================== */
    let ac = null, master = null, musicBus = null, sfxBus = null, muted = false, BANK = null;
    function audio() {
      if (!ac) {
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .12;
          master = ac.createGain(); master.gain.value = 1; master.connect(comp); comp.connect(ac.destination);
          sfxBus = ac.createGain(); sfxBus.gain.value = 1.15; sfxBus.connect(master);
          musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
          // pre-render 4 variations of every material
          const R = makeSfx(ac.sampleRate); BANK = {};
          for (const k in R) BANK[k] = [0, 1, 2, 3].map(() => { const d = R[k](), b = ac.createBuffer(1, d.length, ac.sampleRate); b.copyToChannel ? b.copyToChannel(d, 0) : b.getChannelData(0).set(d); return b; });
        } catch (e) { ac = null; }
      }
      if (ac && ac.state === 'suspended') ac.resume();
      return ac;
    }
    function play(sound, v) {
      if (!audio() || muted || !BANK || !BANK[sound]) return;
      const src = ac.createBufferSource(); src.buffer = BANK[sound][(Math.random() * 4) | 0];
      src.playbackRate.value = rnd(.9, 1.1);
      const g = ac.createGain(); g.gain.value = v;
      src.connect(g); g.connect(sfxBus); src.start();
    }
    function blip({ t = 0, f1, f2, dur = .1, type = 'sine', vol = .1, attack = .003, dest }) {
      const a = ac; if (!a) return;
      const t0 = a.currentTime + t, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur);
      o.connect(g); g.connect(dest || sfxBus); o.start(t0); o.stop(t0 + dur + .05);
    }
    const UI_SND = {
      jump: () => blip({ f1: 380, f2: 760, dur: .09, vol: .05 }),
      checkpoint: () => [1047, 1319, 1568, 2093].forEach((f, k) => blip({ t: k * .07, f1: f, dur: .6, vol: .07 })),
      win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, k) => blip({ t: k * .12, f1: f, dur: 1, vol: .08 })),
      respawn: () => blip({ f1: 900, f2: 1400, dur: .15, vol: .05 })
    };
    function ui(s) { if (audio() && !muted) UI_SND[s](); }

    const CHORDS = [[174.6, 220, 261.6, 329.6], [164.8, 196, 246.9, 293.7], [146.8, 174.6, 220, 261.6], [130.8, 164.8, 196, 246.9]];
    let barIdx = 0, nextBar = 0;
    function musicTick() {
      if (!ac || ac.state !== 'running') return;
      const BAR = 3.2;
      if (nextBar < ac.currentTime) nextBar = ac.currentTime + .1;
      while (nextBar < ac.currentTime + .5) {
        const ch = CHORDS[barIdx % 4], t = nextBar - ac.currentTime;
        ch.forEach(f => { blip({ t, f1: f, dur: BAR + .8, vol: .02, attack: .5, dest: musicBus }); blip({ t, f1: f * 1.004, dur: BAR + .8, vol: .01, attack: .5, type: 'triangle', dest: musicBus }); });
        blip({ t, f1: ch[0] / 2, dur: BAR, vol: .028, attack: .1, dest: musicBus });
        for (let k = 0; k < 4; k++) if (Math.random() < .8) blip({ t: t + k * BAR / 4 + (Math.random() < .3 ? BAR / 8 : 0), f1: ch[(Math.random() * 4) | 0] * 2 * (Math.random() < .3 ? 2 : 1), dur: 1.2, vol: .028, dest: musicBus });
        nextBar += BAR; barIdx++;
      }
    }
    const musicTimer = setInterval(musicTick, 200);

    /* =================== input =================== */
    const keys = new Set();
    let stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, jumpBuf = 0;
    const JB = .14;
    const onKey = e => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (e.type === 'keydown') { if (k === ' ' && !e.repeat) jumpBuf = JB; keys.add(k); audio(); if (k === 'escape') close(); }
      else keys.delete(k);
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const stickEl = q('.ob-stick'), knob = q('.ob-knob'), jumpEl = q('.ob-jump'), R = 52;
    cv.addEventListener('pointerdown', e => {
      audio();
      if (e.clientX > innerWidth * .5) { jumpBuf = JB; jumpEl.classList.add('on'); setTimeout(() => jumpEl.classList.remove('on'), 120); return; }
      if (stick.id !== null) return;
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
      stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.style.bottom = 'auto';
      stickEl.classList.add('active'); cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== stick.id) return;
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
      const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; stick.x = dx / R; stick.y = dy / R;
    });
    const endStick = e => {
      if (e.pointerId !== stick.id) return;
      stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; knob.style.transform = '';
      stickEl.classList.remove('active'); stickEl.style.left = stickEl.style.top = stickEl.style.bottom = '';
    };
    cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const onVis = () => { last = performance.now(); };
    document.addEventListener('visibilitychange', onVis);

    /* =================== physics =================== */
    const pos = new T.Vector3(0, PH.y + .01, 0), vel = new T.Vector3(), spawn = pos.clone();
    let grounded = false, ground = null, coyote = 0, t = 0, cpIdx = 0, won = false, zone = -1;
    let squash = 0, facing = 0, falls = 0, stepT = 0, respawning = 0, snapCam = true, lastVy = 0, shake = 0;
    const SPEED = 4.4, GRAV = 26, JUMP = 9.7, COY = .12, EPS = 1e-4;

    const toastEl = q('.ob-toast'); let toastT;
    function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1500); }
    const cpEl = q('.ob-cp');
    const updateCp = () => { cpEl.textContent = `✦ checkpoint ${cpIdx} / ${cpCount}`; };
    updateCp();

    // Resolve overlaps along the SMALLEST push only (no more sideways teleports),
    // landing whenever the feet came from above the surface.
    function resolve(prevFeet, wasGrounded) {
      grounded = false; ground = null;
      for (let iter = 0; iter < 2; iter++) for (const p of plats) {
        const dx = pos.x - p.pos.x, dy = pos.y - p.pos.y, dz = pos.z - p.pos.z;
        const ox = PH.x + p.half.x - Math.abs(dx), oy = PH.y + p.half.y - Math.abs(dy), oz = PH.z + p.half.z - Math.abs(dz);
        if (ox <= EPS || oy <= EPS || oz <= EPS) continue;
        const top = p.pos.y + p.half.y, feet = pos.y - PH.y, rise = Math.max(0, p.delta.y);
        if (vel.y <= .5 && prevFeet >= top - rise - .14) {
          pos.y = top + PH.y; if (vel.y < 0) { lastVy = vel.y; vel.y = 0; } grounded = true; ground = p; continue;
        }
        if (wasGrounded && vel.y <= .5 && top - feet < .26) { pos.y = top + PH.y + .001; if (vel.y < 0) vel.y = 0; grounded = true; ground = p; continue; }
        if (dy < 0 && oy < Math.min(ox, oz)) { pos.y -= oy; if (vel.y > 0) vel.y = 0; continue; }
        if (ox < oz) { pos.x += Math.sign(dx || 1) * ox; vel.x = 0; } else { pos.z += Math.sign(dz || 1) * oz; vel.z = 0; }
      }
    }

    function activateCheckpoint(p) {
      const idx = p.checkpoint;
      if (idx <= cpIdx) return;
      cpIdx = idx; updateCp();
      const cush = p.squishy ? p : p.partner;
      spawn.set(cush.pos.x, cush.bottom + 2 * cush.h0 + PH.y + .02, cush.pos.z);
      p.decal.material.map = sunTex('#ff3d7f', 'rgba(255,230,150,.9)'); p.decal.material.needsUpdate = true;
      p.decal.userData.pop = 1;
      burstFx('cushion', new T.Vector3(cush.pos.x, cush.pos.y + cush.half.y, cush.pos.z), 1);
      ui('checkpoint'); toast(`checkpoint ✨ ${idx}/${cpCount}`);
    }

    function respawn() {
      respawning = .4; falls++;
      const f = q('.ob-fade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
      setTimeout(() => {
        pos.copy(spawn); vel.set(0, 0, 0); facing = 0; snapCam = true; grounded = false; ground = null;
        ui('respawn');
        if (falls === 4) toast('you got this 💪');
      }, 180);
    }

    function crackAt(p, r) {
      if (!p.crack) return;
      const c = p.crack, lx = (pos.x - p.pos.x) / p.tw + .5, lz = (pos.z - p.pos.z) / p.td + .5;
      const cx = lx * c.W, cy = lz * c.H, rad = r * c.W / p.tw;
      c.x.save(); c.x.beginPath(); c.x.arc(cx, cy, rad, 0, Math.PI * 2); c.x.clip();
      c.x.drawImage(c.edges, 0, 0, c.W, c.H);
      c.x.restore(); c.tex.needsUpdate = true;
    }

    function squishPlatforms(dt) {
      for (const p of plats) if (p.squishy) {
        const prevY = p.pos.y, on = grounded && ground === p;
        const target = on ? p.squishy * .55 : 0;
        p.sqv += ((target - p.sq) * p.stiff - p.sqv * p.damp) * dt;
        p.sq = clamp(p.sq + p.sqv * dt, -.4, .8);
        const s = 1 - p.sq, b = 1 + p.sq * p.bulge;
        p.half.y = p.h0 * s; p.pos.y = p.bottom + p.h0 * s;
        p.mesh.scale.set(b, s, b);
        p.delta.set(0, p.pos.y - prevY, 0);
        if (p.lean) {
          const tx = on ? clamp((pos.x - p.pos.x) / p.half.x, -1, 1) : 0, tz = on ? clamp((pos.z - p.pos.z) / p.half.z, -1, 1) : 0;
          p.lx += (tx - p.lx) * Math.min(1, 9 * dt); p.lz += (tz - p.lz) * Math.min(1, 9 * dt);
          const wob = Math.sin(t * 9) * p.sq * .3;
          p.mesh.rotation.z = -p.lx * p.lean * (1 + wob); p.mesh.rotation.x = p.lz * p.lean * (1 + wob);
        }
      }
    }

    function step(dt) {
      t += dt;
      for (const p of plats) if (p.move) { const prev = p.pos.clone(); p.move(p, t); p.delta.subVectors(p.pos, prev); }
      squishPlatforms(dt);
      if (grounded && ground && (ground.move || ground.squishy)) pos.add(ground.delta);

      if (respawning > 0) { respawning -= dt; vel.set(0, 0, 0); return; }

      let ix = stick.x, iz = stick.y;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (keys.has('w') || keys.has('arrowup')) iz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) iz += 1;
      const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
      if (won) ix = iz = 0;
      const k = Math.min(1, (grounded ? 16 : 8) * dt);
      vel.x += (ix * SPEED - vel.x) * k; vel.z += (iz * SPEED - vel.z) * k;
      if (Math.hypot(ix, iz) > .15) facing = Math.atan2(-ix, -iz);

      coyote = grounded ? COY : coyote - dt; jumpBuf -= dt;
      if (jumpBuf > 0 && coyote > 0 && !won) {
        const g0 = ground, boost = g0 && g0.bouncy ? 1.35 : 1;
        if (g0 && g0.squishy) g0.sqv += 7 * g0.squishy;
        vel.y = JUMP * boost; jumpBuf = 0; coyote = 0; grounded = false; ground = null; squash = -.9;
        ui('jump'); if (boost > 1) play('jelly', .9);
      }
      vel.y = Math.max(-28, vel.y - GRAV * dt);

      // sub-step so fast falls never tunnel through thin things
      const wasGrounded = grounded, n = Math.max(1, Math.ceil(Math.max(Math.abs(vel.y), Math.hypot(vel.x, vel.z)) * dt / .12));
      const sdt = dt / n;
      let landed = false;
      for (let s = 0; s < n; s++) {
        const prevFeet = pos.y - PH.y;
        pos.x += vel.x * sdt; pos.y += vel.y * sdt; pos.z += vel.z * sdt;
        const before = grounded;
        resolve(prevFeet, wasGrounded || before);
        if (grounded && !wasGrounded) landed = true;
        if (grounded) break;
      }

      if (landed && ground) {
        const v = clamp(-lastVy / 10, .5, 1.1);
        squash = Math.min(1.25, v + .3); shake = Math.max(shake, .06 * v);
        play(ground.sound, v);
        if (ground.squishy) ground.sqv += Math.min(9, -lastVy * .9) * ground.squishy;
        pressKey(ground, 1); crackAt(ground, .75);
        burstFx(ground.fx, new T.Vector3(pos.x, pos.y - PH.y, pos.z), v);
        stepT = .2;
      }
      if (grounded && ground) {
        if (ground.checkpoint) activateCheckpoint(ground);
        if (ground.win && !won) win();
        const sp = Math.hypot(vel.x, vel.z);
        if (sp > 1.2) {
          stepT -= dt * sp / SPEED;
          if (stepT <= 0) {
            stepT = .25; play(ground.sound, .55); pressKey(ground, .8); crackAt(ground, .5);
            if (ground.squishy) ground.sqv += 2.2 * ground.squishy;
            if (Math.random() < .6) burstFx(ground.fx, new T.Vector3(pos.x, pos.y - PH.y, pos.z), .15);
          }
        }
      }
      if (pos.y < spawn.y - 6.5) respawn();
    }

    function pressKey(p, amt) {
      if (!p.keyed) return;
      let best = null, bd = 1e9;
      for (const kc of p.mesh.children) if (kc.userData.baseY != null) {
        const d = (p.pos.x + kc.position.x - pos.x) ** 2 + (p.pos.z + kc.position.z - pos.z) ** 2;
        if (d < bd) { bd = d; best = kc; }
      }
      if (best) best.userData.dip = amt;
    }

    function win() {
      won = true; ui('win');
      q('.ob-win p').innerHTML = String(opts.message || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>');
      setTimeout(() => { const c = q('.ob-win'); c.hidden = false; requestAnimationFrame(() => c.classList.add('show')); }, 900);
      if (opts.onWin) opts.onWin();
    }

    /* =================== visuals =================== */
    const camPos = new T.Vector3(), look = new T.Vector3(), tmp = new T.Vector3();
    const fill = q('.ob-progress-fill'), zoneEl = q('.ob-zone');
    function visuals(dt) {
      const zi = pos.z > ZONES[0].until ? 0 : pos.z > ZONES[1].until ? 1 : 2;
      if (zi !== zone) {
        zone = zi; zoneEl.textContent = ZONES[zi].name; zoneEl.classList.remove('pop'); void zoneEl.offsetWidth; zoneEl.classList.add('pop');
        if (musicBus && !muted) musicBus.gain.setTargetAtTime(ZONES[zi].music, ac.currentTime, 1.2);
      }
      if (musicBus && musicBus.gain.value < .01 && ac.state === 'running' && !muted) musicBus.gain.setTargetAtTime(ZONES[zone].music, ac.currentTime, 1.5);
      bg.lerp(ZONES[zone].bg, 1 - Math.exp(-1.8 * dt));
      fill.style.width = clamp(-pos.z / TOTAL * 100, 0, 100) + '%';

      // player (exaggerated squash & stretch) sitting on the tilted surface
      let lean = 0;
      if (grounded && ground && ground.lean) lean = (pos.x - ground.pos.x) * Math.sin(ground.mesh.rotation.z) - (pos.z - ground.pos.z) * Math.sin(ground.mesh.rotation.x);
      player.position.set(pos.x, pos.y + lean, pos.z);
      let dA = facing - player.rotation.y; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
      player.rotation.y += dA * Math.min(1, 12 * dt);
      squash += (0 - squash) * Math.min(1, 9 * dt);
      const s = squash;
      bodyG.scale.set(1 + .38 * s, 1 - .42 * s, 1 + .38 * s);
      const moving = grounded && Math.hypot(vel.x, vel.z) > .5;
      bodyG.position.y = -.16 * Math.max(0, s) + (moving ? Math.abs(Math.sin(t * 16)) * .07 : 0);
      bodyG.rotation.x = moving ? Math.sin(t * 16) * .1 : 0;
      ears.forEach((e, k) => { e.rotation.x = (vel.y > 1 ? .5 : vel.y < -1 ? -.45 : 0) + (moving ? Math.sin(t * 16 + k) * .18 : 0) - s * .5; });

      let best = -Infinity;
      for (const p of plats) if (Math.abs(pos.x - p.pos.x) < p.half.x && Math.abs(pos.z - p.pos.z) < p.half.z) {
        const top = p.pos.y + p.half.y; if (top <= pos.y - PH.y + .05 && top > best) best = top;
      }
      shadow.visible = best > -Infinity;
      if (shadow.visible) { shadow.position.set(pos.x, best + .03 + (grounded ? lean : 0), pos.z); const h = pos.y - PH.y - best; shadow.scale.setScalar(Math.max(.4, 1 - h * .12)); shadow.material.opacity = Math.max(.08, .26 - h * .02); }

      for (const kc of keyCaps) {
        const u = kc.userData; if (!u.dip) continue;
        u.dip = Math.max(0, u.dip - dt * 6);
        kc.position.y = u.baseY - .2 * u.dip;
      }
      for (const p of plats) {
        if (p.decal && p.decal.userData.pop) { const u = p.decal.userData; u.pop = Math.max(0, u.pop - dt * 2); p.decal.scale.setScalar(1 + .45 * Math.sin(u.pop * Math.PI)); }
        if (p.bob) p.bob.position.y = 2.44 + Math.sin(t * 3 + p.pos.z) * .04;
      }
      spinners.forEach(p => { p.mesh.rotation.y += dt * .5; });
      swingers.forEach(p => { const a = p.rope.ropeGeo.attributes.position; a.setXYZ(0, p.rope.pivot.x, p.rope.pivot.y, p.rope.pivot.z); a.setXYZ(1, p.pos.x, p.pos.y + .3, p.pos.z); a.needsUpdate = true; });
      heartPivot.rotation.y += dt * 1.4; heartPivot.position.y = finalTop + 1.8 + Math.sin(t * 2) * .2;
      const hb = 1 + Math.max(0, Math.sin(t * 6)) * .12; heart.scale.setScalar(hb);
      fallers.forEach(f => {
        for (let k = 0; k < f.n; k++) { f.a[k * 3 + 1] -= f.speed * dt * (.6 + (k % 5) * .1); f.a[k * 3] += Math.sin(t + k) * dt * .2; if (f.a[k * 3 + 1] < -6) f.a[k * 3 + 1] = 16; }
        f.pts.geometry.attributes.position.needsUpdate = true;
      });
      for (const p of parts) if (p.life > 0) {
        p.life -= dt; p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 8;
        p.m.scale.multiplyScalar(1 - dt * 1.5); if (p.life <= 0) p.m.visible = false;
      }

      // high chase camera looking down, like the videos
      tmp.set(pos.x * .6, pos.y + 7.2, pos.z + 4.6);
      if (snapCam) { camPos.copy(tmp); look.set(pos.x * .85, pos.y, pos.z - 1.6); snapCam = false; }
      camPos.lerp(tmp, 1 - Math.exp(-5 * dt));
      shake = Math.max(0, shake - dt * .5);
      camera.position.set(camPos.x + rnd(-shake, shake), camPos.y + rnd(-shake, shake), camPos.z);
      tmp.set(pos.x * .85, pos.y, pos.z - 1.6);
      look.lerp(tmp, 1 - Math.exp(-7 * dt));
      camera.lookAt(look);
    }

    /* =================== loop =================== */
    let running = true, last = performance.now();
    function frame(now) {
      if (!running) return;
      const dt = Math.min(.033, Math.max(0, (now - last) / 1000)); last = now;
      step(dt); visuals(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(() => q('.ob-hint').classList.add('hide'), 6000);

    q('.ob-mute').onclick = e => {
      muted = !muted; e.currentTarget.textContent = muted ? '🔇' : '🔊';
      if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, .05);
    };
    q('.ob-x').onclick = () => close();
    q('.ob-win .btn').onclick = () => close();

    function close() {
      if (!running) return;
      running = false; clearInterval(musicTimer);
      removeEventListener('resize', resize); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey);
      document.removeEventListener('visibilitychange', onVis);
      try { if (ac) ac.close(); } catch (e) {}
      renderer.dispose();
      root.classList.add('closing'); setTimeout(() => root.remove(), 250);
      if (opts.onClose) opts.onClose(won);
    }
    root._debug = { pos, vel, spawn, keys, plats, audio, win: () => { if (!won) win(); }, step: dt => { step(dt); visuals(dt); }, jump: () => { jumpBuf = JB; },
      state: () => ({ grounded, cpIdx, won, cpCount, sound: ground && ground.sound, ground }), sfx: () => BANK, makeSfx };
    return { close, root };
  };
  ObbyGame.makeSfx = makeSfx;
})();
