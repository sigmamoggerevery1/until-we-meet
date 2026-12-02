(() => {
  const S = window.SITE;
  const DAY = 864e5;
  const START = new Date(S.start).getTime();
  const TARGET = new Date(S.target).getTime();
  const params = new URLSearchParams(location.search);
  const PREVIEW = !!S.previewKey && params.get('preview') === S.previewKey;
  const TZ = S.timeZone || 'Asia/Almaty';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  const store = {
    key: k => (PREVIEW ? 'cdp_' : 'cd_') + k,
    get(k, d) { try { const v = localStorage.getItem(this.key(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(this.key(k), JSON.stringify(v)); } catch (e) {} }
  };
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = s => esc(s).replace(/\n/g, '<br>');
  const pad = n => String(n).padStart(2, '0');
  const fmtDate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: TZ });
  const fmtTime = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const ICON = { reason: '💌', fortune: '🥠', thenNow: '📸', scratch: '🎟️', jigsaw: '🧩', jar: '📜', obby: '🎮', finale: '💞' };
  const loadScript = (src, globalName) => new Promise((res, rej) => {
    if (window[globalName]) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  const HUES = [340, 12, 285, 200, 325, 40, 300, 160, 355, 260];

  const unlockTime = i => S.gifts[i].type === 'finale' ? TARGET : START + i * DAY;
  const isUnlocked = (i, now = Date.now()) => PREVIEW || now >= unlockTime(i);
  const dayLabel = i => S.gifts[i].type === 'finale' ? `${fmtDate(TARGET)} · the day` : `Day ${i + 1} · ${fmtDate(unlockTime(i))}`;

  const opened = new Set(store.get('opened', []));
  const markOpened = i => { opened.add(i); store.set('opened', [...opened]); };

  const presentHTML = (hue, extra = '') =>
    `<div class="present" style="--hue:${hue}"><div class="lid"><span class="bow"></span></div><div class="base"></div>${extra}</div>`;

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- confetti ---------- */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = null;
  function sizeCv() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  addEventListener('resize', sizeCv); sizeCv();
  const COLORS = ['#ff6fa3', '#ffd38a', '#ff9fc4', '#ffffff', '#c58cff', '#ff8f7a'];
  function confetti(n = 130) {
    if (REDUCED) return;
    for (let k = 0; k < n; k++) parts.push({
      x: innerWidth / 2 + (Math.random() - .5) * 90, y: innerHeight * .45,
      vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 4, g: .26 + Math.random() * .12,
      s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
      c: COLORS[k % COLORS.length], heart: Math.random() < .4, life: 0
    });
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.y < innerHeight + 40 && p.life < 420);
    for (const p of parts) {
      p.life++; p.vy += p.g; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.heart) { cx.font = `${p.s * 2.2}px sans-serif`; cx.fillText('♥', -p.s, p.s); }
      else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(step) : null;
    if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* ---------- sky ---------- */
  const sky = $('#sky');
  for (let k = 0; k < 45; k++) {
    const s = el('span', 'star'), z = Math.random() < .2 ? 3 : 2;
    Object.assign(s.style, { left: Math.random() * 100 + '%', top: Math.random() * 100 + '%', width: z + 'px', height: z + 'px', animationDelay: Math.random() * 3 + 's' });
    sky.appendChild(s);
  }
  for (let k = 0; k < 14; k++) {
    const h = el('span', 'heart', '♥');
    Object.assign(h.style, { left: Math.random() * 100 + '%', fontSize: 10 + Math.random() * 18 + 'px', animationDuration: 13 + Math.random() * 14 + 's', animationDelay: -Math.random() * 22 + 's' });
    sky.appendChild(h);
  }

  /* ---------- countdown ---------- */
  $('#startLabel').textContent = fmtDate(START);
  $('#endLabel').textContent = `${fmtDate(TARGET)} · ${fmtTime(TARGET)}`;
  if (S.headline) $('#headline').textContent = S.headline;
  if (S.footer) $('#foot').textContent = S.footer;
  const totalDays = S.gifts.filter(g => g.type !== 'finale').length;

  let lastUnlocked = -1, celebrated = false;
  function tick() {
    const now = Date.now();
    const diff = Math.max(0, TARGET - now);
    $('#cd-d').textContent = pad(Math.floor(diff / DAY));
    $('#cd-h').textContent = pad(Math.floor(diff / 36e5) % 24);
    $('#cd-m').textContent = pad(Math.floor(diff / 6e4) % 60);
    $('#cd-s').textContent = pad(Math.floor(diff / 1e3) % 60);

    const pct = Math.min(100, Math.max(0, (now - START) / (TARGET - START) * 100));
    $('#fill').style.width = pct + '%';
    $('#dot').style.left = pct + '%';

    const dayNum = Math.floor((now - START) / DAY) + 1;
    if (diff === 0) {
      $('#eyebrow').textContent = 'the wait is over';
      $('#headline').textContent = S.togetherHeadline || 'Together at last 💞';
      if (!celebrated) { celebrated = true; if (now - TARGET < 6e4) { confetti(200); setTimeout(() => confetti(160), 900); } }
    } else if (dayNum >= 1 && dayNum <= totalDays) {
      $('#eyebrow').textContent = `day ${dayNum} of ${totalDays} · counting every second`;
    } else if (dayNum > totalDays) {
      $('#eyebrow').textContent = "it's today · just a few more hours";
    }

    const n = S.gifts.reduce((a, _, i) => a + (isUnlocked(i, now) ? 1 : 0), 0);
    if (n !== lastUnlocked) { lastUnlocked = n; renderGrid(); }
  }

  /* ---------- grid ---------- */
  function lockedMsg(i) {
    const t = unlockTime(i), hrs = Math.ceil((t - Date.now()) / 36e5);
    if (S.gifts[i].type === 'finale') return `This one opens the second the countdown hits zero ⏳`;
    if (hrs <= 24) return `No peeking 🙈 Opens in ${hrs} hour${hrs === 1 ? '' : 's'}`;
    return `No peeking 🙈 This one opens on ${fmtDate(t)}`;
  }

  function renderGrid() {
    const g = $('#grid'); g.innerHTML = '';
    const now = Date.now();
    S.gifts.forEach((gift, i) => {
      const fin = gift.type === 'finale';
      const unlocked = isUnlocked(i, now), isOpen = opened.has(i);
      const state = !unlocked ? 'locked' : isOpen ? 'opened' : 'ready';
      const b = el('button', `gift ${state}${fin ? ' finale' : ''}`);
      b.type = 'button';
      const hue = fin ? 345 : HUES[i % HUES.length];
      const visual = state === 'opened' ? `<span class="opened-icon">${ICON[gift.type] || '🎁'}</span>`
        : presentHTML(hue, state === 'locked' ? '<span class="lock">🔒</span>' : '');
      const label = state === 'locked' ? (fin ? `${fmtDate(TARGET)} · ${fmtTime(TARGET)}` : fmtDate(unlockTime(i)))
        : state === 'ready' ? 'Open me!' : esc(gift.title || '');
      const dayTxt = fin ? 'The day we meet' : `Day ${i + 1}`;
      b.innerHTML = fin
        ? `${visual}<span class="txt"><span class="day">${dayTxt}</span><span class="label">${label}</span></span>`
        : `<span class="day">${dayTxt}</span>${visual}<span class="label">${label}</span>`;
      b.setAttribute('aria-label', `${dayTxt}: ${state === 'locked' ? 'locked' : state === 'ready' ? 'ready to open' : gift.title || 'opened'}`);
      b.onclick = () => state === 'locked' ? toast(lockedMsg(i)) : openGift(i, state === 'ready');
      g.appendChild(b);
    });
    renderCoupons();
  }

  /* ---------- coupons ---------- */
  const coupons = () => store.get('coupons', []);
  function addCoupon(text) { const c = coupons(); if (!c.includes(text)) { c.push(text); store.set('coupons', c); } }
  function renderCoupons() {
    const c = coupons(), w = $('#wallet');
    w.hidden = !c.length;
    $('#coupons').innerHTML = c.map(t => `<div class="coupon"><span>🎟️</span><b>${esc(t)}</b></div>`).join('');
  }

  /* ---------- modal ---------- */
  const modal = $('#modal'), body = $('#modalBody');
  function closeModal() {
    modal.classList.remove('show'); modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('noscroll');
    setTimeout(() => { if (!modal.classList.contains('show')) body.innerHTML = ''; }, 300);
  }
  $('#close').onclick = closeModal;
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('show')) closeModal(); });

  function openGift(i, fresh) {
    const gift = S.gifts[i];
    body.innerHTML = '';
    modal.classList.add('show'); modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('noscroll');
    $('.sheet').scrollTop = 0;

    const showContent = () => {
      body.innerHTML = '';
      body.appendChild(el('div', 'g-head', `<div class="g-day">${esc(dayLabel(i))}</div><h2>${esc(gift.title || '')}</h2>`));
      const content = el('div', 'g-content'); body.appendChild(content);
      (RENDER[gift.type] || RENDER.reason)(gift, content, i);
      if (gift.bonus) body.appendChild(el('div', 'bonus', `<div class="bonus-label">💗 also, a reason I love you</div><p>${nl(gift.bonus)}</p>`));
      if (fresh) { markOpened(i); renderGrid(); }
    };

    if (fresh) {
      const hue = gift.type === 'finale' ? 345 : HUES[i % HUES.length];
      const wrap = el('div', 'unwrap', `<div class="stage"><div class="wig">${presentHTML(hue)}</div></div><p>tap to unwrap</p>`);
      body.appendChild(wrap);
      wrap.addEventListener('click', () => {
        if (wrap.classList.contains('opening')) return;
        wrap.classList.add('opening'); confetti();
        setTimeout(showContent, REDUCED ? 50 : 800);
      });
    } else showContent();
  }

  /* ---------- image loading (square crop, with a pretty fallback) ---------- */
  function fallbackImage(text) {
    const c = document.createElement('canvas'); c.width = c.height = 600;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 600, 600);
    g.addColorStop(0, '#ff6fa3'); g.addColorStop(.5, '#c58cff'); g.addColorStop(1, '#ffd38a');
    x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.textAlign = 'center';
    for (let k = 0; k < 26; k++) { x.font = `${20 + (k * 37) % 50}px sans-serif`; x.fillText('♥', (k * 137) % 600, (k * 89) % 600 + 20); }
    x.fillStyle = '#fff'; x.font = '700 110px "Dancing Script", cursive'; x.fillText(text || 'us ♥', 300, 340);
    return c.toDataURL('image/jpeg', .9);
  }
  function loadSquare(src) {
    return new Promise(res => {
      if (!src) return res(fallbackImage());
      const img = new Image();
      img.onload = () => {
        try {
          const s = Math.min(img.naturalWidth, img.naturalHeight), out = Math.min(s, 1000);
          const c = document.createElement('canvas'); c.width = c.height = out;
          c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, out, out);
          res(c.toDataURL('image/jpeg', .9));
        } catch (e) { res(src); }
      };
      img.onerror = () => res(fallbackImage());
      img.src = src;
    });
  }

  /* ---------- gift renderers ---------- */
  const RENDER = {
    reason(g, c) {
      c.innerHTML = `<div class="paper"><div class="reason-num">Reason #${esc(g.number ?? '')}</div><p class="hand">${nl(g.text)}</p></div>`;
    },

    fortune(g, c, i) {
      const done = store.get('f' + i, false);
      c.innerHTML = `<div class="fortune${done ? ' cracked' : ''}">
          <button class="cookie" type="button" aria-label="Crack the fortune cookie"><span class="half l">🥠</span><span class="half r">🥠</span></button>
          <div class="slip">${nl(g.text)}</div>
        </div><p class="hint">${done ? '' : 'tap the cookie to crack it open'}</p>`;
      if (done) return;
      const f = $('.fortune', c);
      $('.cookie', c).onclick = () => {
        if (f.classList.contains('shaking') || f.classList.contains('cracked')) return;
        f.classList.add('shaking');
        setTimeout(() => { f.classList.remove('shaking'); f.classList.add('cracked'); $('.hint', c).textContent = ''; confetti(50); store.set('f' + i, true); }, 450);
      };
    },

    thenNow(g, c) {
      const pol = (p, label, cls) => `<figure class="polaroid ${cls}"><div class="ph"><img src="${esc(p.img)}" alt="${label}" onerror="this.parentNode.classList.add('missing')"><span class="missing-txt">put a photo at<br>${esc(p.img)}</span></div><figcaption><b>${label}</b>${p.caption ? ' · ' + esc(p.caption) : ''}</figcaption></figure>`;
      c.innerHTML = `<div class="polaroids${g.tall ? ' tall' : ''}">${pol(g.then, 'Then', 'tilt-l')}${pol(g.now, 'Now', 'tilt-r')}</div>${g.tall ? '<p class="hint">tap a photo to see it bigger</p>' : ''}${g.note ? `<p class="hand note">${nl(g.note)}</p>` : ''}`;
      c.querySelectorAll('.ph img').forEach(img => img.addEventListener('click', () => {
        const lb = el('div', 'lightbox', `<img src="${esc(img.getAttribute('src'))}" alt="">`);
        lb.onclick = () => lb.remove();
        document.body.appendChild(lb);
      }));
    },

    scratch(g, c, i) {
      const done = store.get('s' + i, false);
      c.innerHTML = `<div class="scratch"><div class="prize"><div class="prize-label">you won</div><div class="prize-text">${nl(g.prize)}</div><div class="prize-sub">redeemable from ${fmtDate(TARGET)} ❤</div></div>${done ? '' : '<canvas></canvas>'}</div>
        <p class="hint">${done ? 'Saved in your coupon wallet 🎟️' : 'scratch it with your finger ✨'}</p>`;
      if (done) return;
      const cvs = $('canvas', c), wrap = $('.scratch', c);
      requestAnimationFrame(() => {
        const r = wrap.getBoundingClientRect(), d = devicePixelRatio || 1;
        cvs.width = r.width * d; cvs.height = r.height * d;
        const x = cvs.getContext('2d'); x.scale(d, d);
        const gr = x.createLinearGradient(0, 0, r.width, r.height);
        gr.addColorStop(0, '#f7c46c'); gr.addColorStop(.5, '#ffe3a3'); gr.addColorStop(1, '#e9a94f');
        x.fillStyle = gr; x.fillRect(0, 0, r.width, r.height);
        x.fillStyle = 'rgba(255,255,255,.45)';
        for (let k = 0; k < 40; k++) { x.font = `${10 + (k * 7) % 14}px sans-serif`; x.fillText(k % 3 ? '✦' : '♥', (k * 97) % r.width, (k * 53) % r.height + 10); }
        x.fillStyle = 'rgba(110,55,20,.75)'; x.font = '700 20px Quicksand, sans-serif'; x.textAlign = 'center';
        x.fillText('scratch me ✨', r.width / 2, r.height / 2 + 7);
        x.globalCompositeOperation = 'destination-out';
        x.lineCap = x.lineJoin = 'round'; x.lineWidth = 40;
        let drawing = false, last = null, moves = 0, revealed = false;
        const pt = e => { const b = cvs.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        const line = (a, b) => { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] + .01, b[1]); x.stroke(); };
        const check = () => {
          const data = x.getImageData(0, 0, cvs.width, cvs.height).data;
          let clear = 0, tot = 0;
          for (let k = 3; k < data.length; k += 64) { tot++; if (data[k] < 40) clear++; }
          if (clear / tot > .5) reveal();
        };
        const reveal = () => {
          if (revealed) return; revealed = true;
          cvs.style.transition = 'opacity .6s'; cvs.style.opacity = 0; setTimeout(() => cvs.remove(), 600);
          store.set('s' + i, true); addCoupon(g.coupon || g.prize); renderCoupons(); confetti(90);
          $('.hint', c).textContent = 'Saved in your coupon wallet 🎟️';
        };
        cvs.addEventListener('pointerdown', e => { drawing = true; last = pt(e); cvs.setPointerCapture(e.pointerId); line(last, last); });
        cvs.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); line(last, p); last = p; if (++moves % 10 === 0) check(); });
        const end = () => { if (drawing) { drawing = false; check(); } };
        cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', end);
      });
    },

    jigsaw(g, c, i) {
      const N = g.grid || 3, solvedBefore = store.get('j' + i, false);
      c.innerHTML = `<div class="puzzle" style="--n:${N}"></div><p class="hint">${solvedBefore ? '' : 'tap two pieces to swap them'}</p><p class="hand puzzle-msg"></p>`;
      const P = $('.puzzle', c), msg = $('.puzzle-msg', c), hint = $('.hint', c);
      loadSquare(g.img).then(src => {
        const order = [...Array(N * N).keys()];
        if (!solvedBefore) do shuffle(order); while (order.every((v, k) => v === k));
        let sel = null;
        const solved = fresh => {
          P.classList.add('solved'); msg.innerHTML = nl(g.message);
          requestAnimationFrame(() => msg.classList.add('show'));
          hint.textContent = fresh ? 'You did it! 🎉' : '';
          if (fresh) { confetti(); store.set('j' + i, true); }
        };
        const draw = () => {
          P.innerHTML = '';
          order.forEach((piece, pos) => {
            const t = el('button', 'tile' + (pos === sel ? ' sel' : ''));
            t.type = 'button'; t.setAttribute('aria-label', `piece ${pos + 1}`);
            Object.assign(t.style, {
              backgroundImage: `url("${src}")`, backgroundSize: `${N * 100}% ${N * 100}%`,
              backgroundPosition: `${(piece % N) * 100 / (N - 1)}% ${Math.floor(piece / N) * 100 / (N - 1)}%`
            });
            t.onclick = () => tap(pos);
            P.appendChild(t);
          });
        };
        const tap = pos => {
          if (P.classList.contains('solved')) return;
          if (sel === null) sel = pos;
          else if (sel === pos) sel = null;
          else { [order[sel], order[pos]] = [order[pos], order[sel]]; sel = null; }
          draw();
          if (order.every((v, k) => v === k)) solved(true);
        };
        draw();
        if (solvedBefore) solved(false);
      });
    },

    jar(g, c, i) {
      const done = store.get('jar' + i, false);
      c.innerHTML = `<div class="jarwrap${done ? ' done' : ''}">
          <button class="jar" type="button" aria-label="Open the jar"><div class="jar-lid"></div>
            <div class="jar-glass"><i style="left:14px;top:22px">♥</i><i style="right:16px;top:40px">♥</i><i style="left:24px;bottom:18px">♥</i><i style="right:22px;bottom:30px">♥</i><div class="jar-scroll"></div></div>
          </button><p class="hint">tap the jar</p></div>
        <div class="paper letter${done ? ' show' : ''}"><p class="hand">${nl(g.letter)}</p>${g.signoff ? `<p class="hand sign">${nl(g.signoff)}</p>` : ''}</div>`;
      if (done) return;
      const w = $('.jarwrap', c);
      $('.jar', c).onclick = () => {
        if (w.classList.contains('out')) return;
        w.classList.add('out'); $('.hint', w).textContent = '';
        setTimeout(() => { w.classList.add('done'); $('.letter', c).classList.add('show'); confetti(60); store.set('jar' + i, true); }, 1300);
      };
    },

    obby(g, c, i) {
      const done = store.get('ob' + i, false);
      c.innerHTML = `<div class="obby-card">
          <div class="obby-icons">❄️ <span>›</span> ⌨️ <span>›</span> 🍓 <span>›</span> 💗</div>
          <p>Help the little bunny hop through the ice kitchen, across the giant keyboard and through the pink sweets to reach the heart.</p>
          <p class="obby-sub">🎧 sound on for the ASMR</p>
          <button class="btn obby-play" type="button">${done ? 'play again ▶' : 'play ▶'}</button>
        </div>
        ${done ? `<p class="hand puzzle-msg show">${nl(g.message)}</p>` : ''}`;
      const play = $('.obby-play', c);
      play.onclick = async () => {
        play.disabled = true; play.textContent = 'loading…';
        try {
          await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'THREE');
          await loadScript('obby.js', 'ObbyGame');
        } catch (e) {
          play.disabled = false; play.textContent = 'play ▶'; toast('Could not load the game, check your internet 💭'); return;
        }
        window.ObbyGame.start({
          keys: g.keys, message: g.message,
          onWin: () => { store.set('ob' + i, true); setTimeout(() => confetti(180), 900); },
          onClose: () => { const fresh = el('div', 'g-content'); c.replaceWith(fresh); RENDER.obby(g, fresh, i); }
        });
        play.disabled = false; play.textContent = 'play ▶';
      };
    },

    finale(g, c) {
      c.innerHTML = `<div class="finale-top">💞</div><div class="paper"><p class="hand">${nl(g.letter)}</p>${g.signoff ? `<p class="hand sign">${nl(g.signoff)}</p>` : ''}</div>`;
      setTimeout(() => confetti(160), 400);
      setTimeout(() => confetti(120), 1400);
    }
  };

  /* ---------- passcode gate ---------- */
  function gate(cb) {
    if (!S.passcode || PREVIEW || store.get('in', false)) return cb();
    const g = $('#gate'); g.hidden = false;
    $('#gateHint').textContent = S.passcodeHint || '';
    setTimeout(() => $('#gateInput').focus(), 100);
    $('#gateForm').onsubmit = e => {
      e.preventDefault();
      const norm = s => String(s).trim().toLowerCase();
      if (norm($('#gateInput').value) === norm(S.passcode)) {
        store.set('in', true); g.hidden = true; confetti(80); cb();
      } else {
        $('#gateErr').textContent = 'Hmm, not quite… try again 💭';
        const card = $('.gate-card'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      }
    };
  }

  /* ---------- go ---------- */
  if (PREVIEW) $('#previewBanner').hidden = false;
  tick();
  setInterval(tick, 1000);
  gate(() => {});
})();
