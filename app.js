// ---- Config: put the real business WhatsApp number here (international format, no +) ----
const WHATSAPP = '972500000000';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const eo = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------- State ----------------
const state = {
  tier: 'premium',
  color: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.colors[0]])),
  option: { earphones: 'Type-C', gloves: 'M', jersey: 'L', shorts: 'M' },
  extras: new Set(),           // items added on top of a ready box
  picked: new Set(['goggles', 'gloves', 'buff']), // items in a build-your-own box
  focus: 'goggles',
  engrave: '', buffText: '', boxName: '', card: '', jerseyName: '', jerseyNum: '',
  upload: { flask: null, buff: null }, // { url, name }
};
const T = () => TIERS[state.tier];
const inTier = (k) => !T().byo && T().items.includes(k);
const inBox = (k) => (T().byo ? state.picked.has(k) : inTier(k) || state.extras.has(k));
const boxItems = () => Object.keys(ITEMS).filter(inBox);
const photo = (k) => img(k, state.color[k]);
const imgTag = (k, src = photo(k), cls = '') => `<img src="${src}" alt="${ITEMS[k].name}" class="${ITEMS[k].tile ? 'tile ' : ''}${cls}" decoding="async">`;

// ---------------- Nav ----------------
const nav = $('.nav');
const navState = () => nav.classList.toggle('solid', scrollY > 40);

// ---------------- Hero: entrance + parallax ----------------
const enterEls = [...$$('.hero h1 .ln'), $('.lede'), $('.hero-cta'), $('.hero-visual'), $('.hero-facts')];
if (!reduceMotion) {
  enterEls.forEach((el) => el.classList.add('enter'));
  requestAnimationFrame(() => requestAnimationFrame(() => enterEls.forEach((el, i) => {
    el.style.transitionDelay = `${i === 3 ? 0 : 120 + i * 90}ms`;
    el.classList.add('entered');
  })));
}
const heroVisual = $('.hero-visual');
function heroFrame() {
  if (reduceMotion) return;
  const y = Math.min(scrollY, innerHeight);
  heroVisual.style.transform = `translateY(${y * -0.1}px)`;
}

// ---------------- Snow ----------------
// Canvas snowfall behind the hero. Pauses when the hero is off screen or the tab is hidden.
function makeSnow(canvas, density = 1) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, flakes = [], raf = 0, last = 0, running = false;
  const rand = (a, b) => a + Math.random() * (b - a);
  const flake = (y) => {
    const r = Math.pow(Math.random(), 2.2) * 2.4 + 0.6; // mostly small, a few big ones (closer = bigger, faster, brighter)
    return { x: rand(0, w), y: y ?? rand(0, h), r, v: 14 + r * 22, a: 0.18 + r * 0.22, sway: rand(0.4, 1.2), ph: rand(0, 6.28) };
  };
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(170, Math.round((w * h) / 9000 * density));
    flakes = Array.from({ length: n }, () => flake());
  }
  function draw(dt, t) {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += Math.sin(t * f.sway + f.ph) * 0.25 + 6 * dt; // gentle sway + light wind
      if (f.y > h + 4) Object.assign(f, flake(-4));
      if (f.x > w + 4) f.x = -4;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = '#ecebe6'; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    draw(dt, now / 1000);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (running || reduceMotion) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  size();
  if (reduceMotion) draw(0, 0); // a still snowfall
  addEventListener('resize', () => { size(); if (!running) draw(0, 0); });
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}
makeSnow($('#snow'));

// Snow puff when the lid lands
const puffCanvas = $('#puff');
function snowPuff() {
  if (reduceMotion) return;
  const ctx = puffCanvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = puffCanvas.clientWidth, H = puffCanvas.clientHeight;
  puffCanvas.width = W * dpr; puffCanvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vr = puffCanvas.getBoundingClientRect(), br = pkBox.getBoundingClientRect();
  const x0 = br.left - vr.left - br.width * 0.03, x1 = br.right - vr.left + br.width * 0.03, y0 = br.top - vr.top + br.height * 0.24;
  const ps = Array.from({ length: 70 }, () => {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const x = dir < 0 ? x0 + 4 : x1 - 4;
    return { x, y: y0 + (Math.random() - 0.7) * br.height * 0.3, vx: dir * (30 + Math.random() * 140), vy: -(20 + Math.random() * 90), r: 0.8 + Math.random() * 2.4, life: 0.7 + Math.random() * 0.6 };
  });
  const t0 = performance.now();
  const step = (now) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of ps) {
      if (t > p.life) continue;
      alive++;
      const k = 1 - t / p.life;
      ctx.globalAlpha = 0.85 * k;
      ctx.beginPath();
      ctx.arc(p.x + p.vx * t, p.y + p.vy * t + 60 * t * t, p.r, 0, 6.283);
      ctx.fillStyle = '#ecebe6'; ctx.fill();
    }
    if (alive) requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(step);
}

// ---------------- Showcase: one product per scroll step ----------------
const SHOW = [
  ['goggles', 'orange'], ['jersey', 'navy'], ['gloves', 'black'], ['buff', 'wine'], ['beanie', 'grey'], ['shorts', 'black'],
  ['flask', 'silver'], ['earwarmer', 'black'], ['socks', 'blue'], ['sunglasses', 'yellow'], ['bottle', 'lightblue'], ['earphones', 'red'], ['lanyard', 'black'],
];
$('.show').style.height = `${SHOW.length * 75}vh`;
const showImgs = $('#showImgs');
showImgs.innerHTML = SHOW.map(([k, c]) => `<img src="${img(k, c)}" alt="${ITEMS[k].name}" class="${ITEMS[k].tile ? 'tile' : ''}" decoding="async">`).join('');
const showEls = [...showImgs.children];
$('#showTotal').textContent = String(SHOW.length).padStart(2, '0');
$('#showDots').innerHTML = SHOW.map(() => '<i></i>').join('');
const dots = [...$('#showDots').children];
let showIndex = -1;
function setShow(i) {
  if (i === showIndex) return;
  const prev = showIndex;
  showIndex = i;
  showEls.forEach((el, j) => { el.classList.toggle('on', j === i); el.classList.toggle('out', prev !== -1 && j === prev && i > prev); });
  dots.forEach((d, j) => d.classList.toggle('on', j <= i));
  const text = $('.show-text');
  const [k] = SHOW[i];
  const apply = () => {
    $('#showIdx').textContent = String(i + 1).padStart(2, '0');
    $('#showName').textContent = ITEMS[k].name;
    $('#showDesc').textContent = ITEMS[k].desc;
    text.classList.remove('swap');
  };
  if (prev === -1 || reduceMotion) apply(); else { text.classList.add('swap'); setTimeout(apply, 180); }
}
function showFrame() {
  const sec = $('.show'), r = sec.getBoundingClientRect();
  const p = clamp(-r.top / (sec.offsetHeight - innerHeight));
  setShow(Math.min(SHOW.length - 1, Math.floor(p * SHOW.length)));
}

// ---------------- Packing: items drop into the box, lid closes ----------------
const PACK = [['shorts', 'black'], ['jersey', 'red'], ['gloves', 'black'], ['earwarmer', 'black'], ['buff', 'black'], ['goggles', 'orange'], ['flask', 'silver'], ['socks', 'black'], ['sunglasses', 'blue']];
// landing slots: [x offset as fraction of box width, row (0 = front), rotation]
const SLOTS = [[-0.24, 2, -8], [0.22, 2, 6], [0, 2, -3], [-0.3, 1, 7], [0.3, 1, -6], [0, 1, 4], [-0.22, 0, -10], [0.24, 0, 9], [0.02, 0, -2]];
const pkBox = $('#pkBox'), pkLid = $('#pkLid'), pkFront = $('.pk-front'), pkFrontLabel = $('.pk-front span');
$('#pkItems').innerHTML = PACK.map(([k, c]) => `<div class="pk-item"><img src="${img(k, c)}" class="${ITEMS[k].tile ? 'tile' : ''}" alt=""></div>`).join('');
const pkEls = [...$('#pkItems').children];
let packLabel = '';
// Plays on its own (time-based, ~4.7s) once the section is in view, so it never depends on scroll speed.
const PACK_D = 4.7;
function packRender(t) {
  const W = pkBox.offsetWidth, H = pkBox.offsetHeight;
  const frontTop = H * 0.4, size = W * 0.36;
  let now = '';
  pkEls.forEach((el, i) => {
    const a = 0.25 + i * 0.32, u = clamp((t - a) / 0.62);
    const [sx, row, rot] = SLOTS[i];
    const x = W / 2 + sx * W - size / 2;
    const yEnd = frontTop - size * 0.55 - row * H * 0.075;
    const yStart = -innerHeight * 0.85 - size;
    let y;
    if (u < 0.8) { const f = u / 0.8; y = lerp(yStart, yEnd, f * f); } // falls, speeding up
    else y = yEnd - Math.sin(((u - 0.8) / 0.2) * Math.PI) * size * 0.05; // small settle on landing
    const r = lerp(rot * 3, rot, Math.min(1, u / 0.8));
    el.style.width = `${size}px`;
    el.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
    el.style.opacity = u > 0 ? 1 : 0;
    if (u > 0.35 && u < 1 && !now) now = ITEMS[PACK[i][0]].name;
  });
  const lid = eo(clamp((t - 3.55) / 0.5));
  pkLid.style.transform = `translateY(${lerp(-innerHeight * 1.1, 0, lid)}px) rotate(${lerp(-6, 0, lid)}deg)`;
  pkFront.style.height = `${lerp(60, 74, eo(clamp((t - 3.95) / 0.2)))}%`;
  pkFrontLabel.style.opacity = String(1 - clamp((t - 3.9) / 0.15));
  pkBox.style.transform = `translateX(-50%) scale(${1 + 0.04 * eo(clamp((t - 4.1) / 0.5))})`;
  const label = t >= 4.05 ? 'סגור, ומוכן לטיסה.' : now ? `נכנס: <b>${now}</b>` : '&nbsp;';
  if (label !== packLabel) { packLabel = label; $('#packNow').innerHTML = label; }
  $('#packReplay').hidden = t < PACK_D;
}
let packRaf = 0;
function packPlay() {
  cancelAnimationFrame(packRaf);
  const start = performance.now();
  let puffed = false;
  const step = (now) => {
    const t = (now - start) / 1000;
    packRender(Math.min(t, PACK_D));
    if (!puffed && t >= 4.02) { puffed = true; snowPuff(); }
    if (t < PACK_D) packRaf = requestAnimationFrame(step);
  };
  packRaf = requestAnimationFrame(step);
}
function packFrame() {} // kept for the scroll loop below; packing is time-based now
packRender(reduceMotion ? PACK_D : 0);
// Plays at the start: once the page and the product photos are ready
Promise.all([document.fonts.ready, ...pkEls.map((el) => el.firstElementChild.decode().catch(() => {}))])
  .then(() => setTimeout(() => { if (!reduceMotion) packPlay(); }, 350));
$('#packReplay').addEventListener('click', packPlay);

let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { navState(); heroFrame(); showFrame(); packFrame(); ticking = false; });
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
navState(); showFrame(); packFrame();

// ---------------- Tiers ----------------
const COLLAGE = {
  classic: [['buff', 'black', 46, 50, 44], ['flask', 'silver', 20, 30, 22], ['socks', 'black', 80, 32, 26]],
  premium: [['goggles', 'black', 50, 46, 58], ['gloves', 'black', 16, 40, 26], ['buff', 'wine', 84, 52, 26]],
  custom: [['jersey', 'red', 50, 48, 52], ['flask', 'silver', 14, 40, 20], ['goggles', 'orange', 84, 36, 36]],
  byo: [['shorts', 'black', 26, 50, 34], ['earwarmer', 'black', 72, 34, 34], ['sunglasses', 'yellow', 70, 72, 34]],
};
$('#tiers').innerHTML = Object.entries(TIERS).map(([k, t]) => `
  <article class="tier reveal ${k === 'premium' ? 'featured' : ''}">
    <div class="tier-photos">${COLLAGE[k].map(([it, c, x, y, w]) => `<img src="${img(it, c)}" alt="" style="width:${w}%;left:${x}%;top:${y}%;transform:translate(-50%,-50%)" loading="lazy">`).join('')}</div>
    <div class="tier-head"><span class="tier-name">${t.name}</span>${k === 'premium' ? '<span class="tier-tag">הכי משתלמת</span>' : ''}</div>
    <div class="tier-price">${t.byo ? `<small style="margin:0">לפי פריט, מ-</small>₪${minByo()}` : `₪${t.price}<small>${t.ship ? `+ ₪${t.ship} משלוח` : 'משלוח כלול'}</small>`}</div>
    ${t.byo ? '' : `<p class="save">חוסכים ₪${t.items.reduce((a, i) => a + ITEMS[i].price, 0) + BYO.boxFee - t.price} לעומת בנייה לבד</p>`}
    <p>${t.pitch}</p>
    ${t.byo ? `<ul>${Object.entries(ITEMS).slice(0, 6).map(([, it]) => `<li>${it.name}<span>₪${it.price}</span></li>`).join('')}<li>ועוד ${Object.keys(ITEMS).length - 6} פריטים<span></span></li></ul>`
      : `<ul>${t.items.map((i) => `<li>${ITEMS[i].name}<span>${ITEMS[i].colors.length > 1 ? `${ITEMS[i].colors.length} צבעים` : ''}</span></li>`).join('')}<li>${t.box}<span></span></li></ul>`}
    <a href="#build" class="btn" data-pick="${k}">${t.byo ? 'לבנות קופסה' : `להרכיב ${t.name}`}</a>
  </article>`).join('');
function minByo() { return Object.values(ITEMS).map((i) => i.price).sort((a, b) => a - b).slice(0, BYO.minItems).reduce((a, b) => a + b, 0) + BYO.boxFee; }
$$('[data-pick]').forEach((b) => b.addEventListener('click', () => setTier(b.dataset.pick)));

// ---------------- Builder ----------------
const tabs = $('#tierTabs');
tabs.innerHTML = Object.entries(TIERS).map(([k, t]) => `<button class="tab" role="tab" data-tier="${k}" aria-selected="${k === state.tier}">${t.byo ? t.name : `${t.name} · ₪${t.price}`}</button>`).join('');
tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tier]'); if (b) setTier(b.dataset.tier); });

function setTier(t) {
  state.tier = t;
  state.extras.clear();
  const items = boxItems();
  if (!items.includes(state.focus)) state.focus = items[0] || 'goggles';
  tabs.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tier === t)));
  renderBuilder();
}

function controlsFor(key) {
  const it = ITEMS[key], cur = state.color[key];
  let html = '';
  if (it.colors.length > 1) {
    html += `<div><span class="ctl-label">${it.colorLabel || 'צבע'}</span><span class="swatches" role="group" aria-label="${it.colorLabel || 'צבע'}: ${it.name}">${it.colors.map((c) =>
      `<button class="swatch" style="background:${HEX[c]}" data-item="${key}" data-color="${c}" aria-pressed="${c === cur}" aria-label="${COLOR_NAME[c]}" title="${COLOR_NAME[c]}"></button>`).join('')}</span>
      <span class="color-name" data-name="${key}">${COLOR_NAME[cur]}${it.colorNote ? ` · ${it.colorNote[cur]}` : ''}</span></div>`;
  } else {
    html += `<div><span class="ctl-label">צבע</span><span class="color-name">${COLOR_NAME[cur]}</span></div>`;
  }
  if (it.option) {
    html += `<div><span class="ctl-label">${it.option.label}</span><span class="chips">${it.option.values.map((v) =>
      `<button class="chip" data-opt="${key}" data-val="${v}" aria-pressed="${state.option[key] === v}">${v}</button>`).join('')}</span></div>`;
  }
  return html;
}

const uploadUI = (key, label) => {
  const u = state.upload[key];
  return `<div class="upload"><label class="btn-file">${u ? 'להחליף תמונה' : label}<input type="file" accept="image/*" data-upload="${key}"></label>
    ${u ? `<span class="file-name">${esc(u.name)}</span><button class="x" data-unupload="${key}" aria-label="להסיר תמונה">×</button>` : ''}</div>`;
};

function personalFields(key) {
  const custom = !!T().custom;
  if (key === 'jersey' && inBox('jersey')) return `<div class="two-fields">
      <div class="field"><label for="jerseyName">שם על הגב</label><input id="jerseyName" maxlength="12" value="${esc(state.jerseyName)}" placeholder="NOA" dir="ltr"></div>
      <div class="field"><label for="jerseyNum">מספר</label><input id="jerseyNum" inputmode="numeric" maxlength="2" value="${esc(state.jerseyNum)}" placeholder="23" dir="ltr"></div></div>`;
  if (!custom) return '';
  if (key === 'flask') return `<div class="field"><label for="engrave">חריטה על הפלאסק, עד 12 תווים</label><input id="engrave" maxlength="12" value="${esc(state.engrave)}" placeholder="NOA · 2026"></div>${uploadUI('flask', 'או להעלות לוגו לחריטה')}`;
  if (key === 'buff') return `<div class="field"><label for="buffText">הדפסה על הבאף, עד 10 תווים</label><input id="buffText" maxlength="10" value="${esc(state.buffText)}" placeholder="שם או כינוי"></div>${uploadUI('buff', 'או להעלות תמונה להדפסה')}`;
  return '';
}

function rowHTML(k) {
  const it = ITEMS[k], on = inBox(k), included = inTier(k);
  const isPersonal = (T().custom && (k === 'flask' || k === 'buff')) || (k === 'jersey' && on);
  const right = included ? '<span class="included">כלול</span>'
    : `<button class="add-btn" data-toggle="${k}" aria-pressed="${on}">${on ? '✓ בקופסה' : `+ ₪${it.price}`}</button>`;
  return `<div class="row ${on ? '' : 'off'}" data-row="${k}">
    <button class="thumb" data-focus="${k}" aria-label="להציג ${it.name}">${imgTag(k)}</button>
    <div><div class="row-head"><h3>${it.name}${isPersonal ? '<span class="custom-tag">אישי</span>' : ''}</h3>${right}</div><p>${it.desc}</p>
      <div class="row-controls">${controlsFor(k)}</div>${personalFields(k)}</div>
  </div>`;
}

function renderBuilder() {
  const t = T();
  let html = '';
  if (t.byo) {
    html += Object.keys(ITEMS).map(rowHTML).join('');
  } else {
    html += t.items.map(rowHTML).join('');
    const rest = Object.keys(ITEMS).filter((k) => !t.items.includes(k));
    if (rest.length) html += `<div class="group-title">אפשר להוסיף לקופסה</div>${rest.map(rowHTML).join('')}`;
  }
  html += `<div class="row"><div class="thumb" aria-hidden="true"><svg viewBox="0 0 60 60" width="46"><rect x="8" y="22" width="44" height="28" rx="3" fill="#2c2b28"/><rect x="5" y="15" width="50" height="10" rx="2" fill="#3a3935"/></svg></div>
    <div><h3>${t.box}${t.custom ? '<span class="custom-tag">אישי</span>' : ''}</h3>
      ${t.custom ? `<div class="field"><label for="boxName">שם על המכסה</label><input id="boxName" maxlength="16" value="${esc(state.boxName)}" placeholder="למשל: נועה"></div>` : ''}
      <div class="field"><label for="card">כרטיס ברכה בכתב יד, בחינם</label><textarea id="card" rows="2" maxlength="160" placeholder="מה לכתוב בכרטיס?">${esc(state.card)}</textarea></div>
    </div></div>`;
  $('#builderItems').innerHTML = html;
  renderPreview();
  renderSummary();
}

function overlayFor(k) {
  const custom = !!T().custom;
  let o = '';
  if (k === 'flask' && custom) {
    if (state.upload.flask) o += `<img class="ov ov-img ov-engrave" src="${state.upload.flask.url}" style="left:28%;top:30%;width:44%;height:${state.engrave ? 34 : 44}%" alt="">`;
    if (state.engrave) o += `<span class="ov engrave" style="left:50%;top:${state.upload.flask ? 74 : 57}%;font-size:clamp(12px,1.7vw,21px)">${esc(state.engrave)}</span>`;
  }
  if (k === 'buff' && custom) {
    if (state.upload.buff) o += `<img class="ov ov-img ov-print ${['grey', 'khaki'].includes(state.color.buff) ? 'on-light' : ''}" src="${state.upload.buff.url}" style="left:33%;top:50%;width:34%;height:26%" alt="">`;
    if (state.buffText) o += `<span class="ov print" style="left:50%;top:${state.upload.buff ? 82 : 64}%;font-size:clamp(12px,1.5vw,18px)">${esc(state.buffText)}</span>`;
  }
  if (k === 'jersey' && (state.jerseyName || state.jerseyNum)) o += `<span class="jersey-tag">${esc(state.jerseyName || '')}${state.jerseyName && state.jerseyNum ? ' · ' : ''}${esc(state.jerseyNum || '')}</span>`;
  return o;
}

function renderPreview() {
  const items = boxItems();
  const k = items.includes(state.focus) ? state.focus : items[0];
  const t = T();
  if (!k) { $('#preview').innerHTML = '<div class="preview-main"><p class="muted">בוחרים פריטים מהרשימה, והם יופיעו כאן.</p></div>'; return; }
  state.focus = k;
  $('#preview').innerHTML = `
    <div class="preview-main"><div class="mock">${imgTag(k, photo(k), 'base')}${overlayFor(k)}</div></div>
    <div class="preview-cap"><span>${ITEMS[k].name} · ${COLOR_NAME[state.color[k]]}</span><span>${t.custom && state.boxName ? `על המכסה: ${esc(state.boxName)}` : `${items.length} פריטים בקופסה`}</span></div>
    <div class="preview-grid">${items.map((i) => `<button data-focus="${i}" aria-pressed="${i === k}" aria-label="${ITEMS[i].name}">${imgTag(i)}</button>`).join('')}</div>`;
}

function totals() {
  const t = T();
  if (t.byo) {
    const items = [...state.picked];
    const sub = items.reduce((s, k) => s + ITEMS[k].price, 0) + (items.length ? BYO.boxFee : 0);
    const ship = sub >= BYO.freeShipFrom || !items.length ? 0 : BYO.ship;
    return { lines: [[`${items.length} פריטים`, items.reduce((s, k) => s + ITEMS[k].price, 0)], ['קופסה ואריזה', items.length ? BYO.boxFee : 0]], ship, total: sub + ship, ok: items.length >= BYO.minItems };
  }
  const extra = [...state.extras].reduce((s, k) => s + ITEMS[k].price, 0);
  const sub = t.price + extra;
  const ship = t.ship && sub < BYO.freeShipFrom ? t.ship : 0;
  const lines = [[`קופסת ${t.name}`, t.price]];
  if (extra) lines.push([`תוספות (${state.extras.size})`, extra]);
  return { lines, ship, total: sub + ship, ok: true };
}

function renderSummary() {
  const s = totals();
  const t = T();
  const need = t.byo && !s.ok ? `<span class="sum-note">עוד ${BYO.minItems - state.picked.size} פריטים לפחות כדי להזמין</span>` : '';
  const toFree = s.ship && !t.byo ? '' : (t.byo && s.ship ? `<span class="sum-note">עוד ₪${BYO.freeShipFrom - (s.total - s.ship)} למשלוח חינם</span>` : '');
  $('#summary').innerHTML = `
    ${s.lines.map(([l, v]) => `<div class="sum-line"><span>${l}</span><span>₪${v}</span></div>`).join('')}
    <div class="sum-line"><span>משלוח</span><span>${s.ship ? `₪${s.ship}` : 'חינם'}</span></div>
    <div class="sum-line sum-total"><span>סה"כ</span><span>₪${s.total}</span></div>
    ${need}${toFree}
    <a class="btn" id="order" target="_blank" rel="noopener" href="${orderLink()}" aria-disabled="${!s.ok}">להזמנה בוואטסאפ</a>
    <small>${state.upload.flask || state.upload.buff ? 'את התמונה המקורית שולחים לנו באותה שיחה.' : 'שולחים את ההרכבה, ואנחנו חוזרים עם אישור ותשלום.'}</small>`;
}

function orderText() {
  const t = T(), s = totals();
  const lines = [t.byo ? `היי, אני רוצה קופסת APRES שבניתי בעצמי (₪${s.total})` : `היי, אני רוצה להזמין קופסת APRES ${t.name} (₪${s.total})`];
  boxItems().forEach((k) => {
    const it = ITEMS[k], bits = [COLOR_NAME[state.color[k]]];
    if (it.option) bits.push(`${it.option.label} ${state.option[k]}`);
    if (k === 'jersey' && (state.jerseyName || state.jerseyNum)) bits.push(`על הגב: ${state.jerseyName} ${state.jerseyNum}`.trim());
    lines.push(`• ${it.name}: ${bits.join(', ')}${!t.byo && state.extras.has(k) ? ` (תוספת ₪${it.price})` : ''}`);
  });
  if (t.custom) {
    if (state.engrave) lines.push(`חריטה על הפלאסק: ${state.engrave}`);
    if (state.upload.flask) lines.push(`לוגו לחריטה על הפלאסק: ${state.upload.flask.name} (שולח/ת בצ'אט)`);
    if (state.buffText) lines.push(`הדפסה על הבאף: ${state.buffText}`);
    if (state.upload.buff) lines.push(`תמונה להדפסה על הבאף: ${state.upload.buff.name} (שולח/ת בצ'אט)`);
    if (state.boxName) lines.push(`שם על הקופסה: ${state.boxName}`);
  }
  if (state.card) lines.push(`כרטיס ברכה: ${state.card}`);
  return lines.join('\n');
}
const orderLink = () => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderText())}`;
const refresh = () => { renderPreview(); renderSummary(); };

function swapImg(el, src) {
  if (!el || el.getAttribute('src') === src) return;
  if (reduceMotion) { el.src = src; return; }
  el.classList.add('fading');
  const next = new Image();
  next.src = src;
  next.decode().catch(() => {}).then(() => { el.src = src; el.classList.remove('fading'); });
}

$('#build').addEventListener('click', (e) => {
  const sw = e.target.closest('.swatch');
  if (sw) {
    const k = sw.dataset.item;
    state.color[k] = sw.dataset.color;
    sw.parentElement.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === sw)));
    const it = ITEMS[k];
    $(`[data-name="${k}"]`).textContent = COLOR_NAME[state.color[k]] + (it.colorNote ? ` · ${it.colorNote[state.color[k]]}` : '');
    swapImg($(`.row[data-row="${k}"] .thumb img`), photo(k));
    state.focus = k;
    return refresh();
  }
  const chip = e.target.closest('[data-opt]');
  if (chip) {
    state.option[chip.dataset.opt] = chip.dataset.val;
    chip.parentElement.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b === chip)));
    return renderSummary();
  }
  const tog = e.target.closest('[data-toggle]');
  if (tog) {
    const k = tog.dataset.toggle, set = T().byo ? state.picked : state.extras;
    if (set.has(k)) set.delete(k); else { set.add(k); state.focus = k; }
    const row = tog.closest('.row');
    row.outerHTML = rowHTML(k);
    return refresh();
  }
  const un = e.target.closest('[data-unupload]');
  if (un) {
    const k = un.dataset.unupload;
    URL.revokeObjectURL(state.upload[k].url);
    state.upload[k] = null;
    $(`.row[data-row="${k}"]`).outerHTML = rowHTML(k);
    state.focus = k;
    return refresh();
  }
  const f = e.target.closest('[data-focus]');
  if (f) { state.focus = f.dataset.focus; renderPreview(); }
});

$('#builderItems').addEventListener('change', (e) => {
  const inp = e.target.closest('[data-upload]');
  if (!inp || !inp.files[0]) return;
  const file = inp.files[0], k = inp.dataset.upload;
  if (!file.type.startsWith('image/')) return;
  if (state.upload[k]) URL.revokeObjectURL(state.upload[k].url);
  state.upload[k] = { url: URL.createObjectURL(file), name: file.name };
  $(`.row[data-row="${k}"]`).outerHTML = rowHTML(k);
  state.focus = k;
  refresh();
});

$('#builderItems').addEventListener('input', (e) => {
  const id = e.target.id, v = e.target.value;
  if (id === 'engrave') { state.engrave = v; state.focus = 'flask'; }
  else if (id === 'buffText') { state.buffText = v; state.focus = 'buff'; }
  else if (id === 'jerseyName') { state.jerseyName = v.toUpperCase(); state.focus = 'jersey'; }
  else if (id === 'jerseyNum') { state.jerseyNum = v.replace(/\D/g, ''); e.target.value = state.jerseyNum; state.focus = 'jersey'; }
  else if (id === 'boxName') state.boxName = v;
  else if (id === 'card') { state.card = v; return renderSummary(); }
  else return;
  refresh();
});

$('#teamsCta').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('היי, אני רוצה הצעת מחיר לקופסאות APRES ממותגות לחברה')}`;

renderBuilder();

// Preload every colour photo once the page is idle, so swatch swaps are instant
(window.requestIdleCallback || setTimeout)(() => {
  Object.entries(ITEMS).forEach(([k, it]) => it.colors.forEach((c) => { const i = new Image(); i.src = img(k, c); }));
});

// ---------------- Reveal on scroll ----------------
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
$$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 80}ms`; io.observe(el); });
