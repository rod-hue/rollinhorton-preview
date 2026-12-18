/* Rollin Horton | site.js */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static/.test(location.search);
if (reduce) document.documentElement.classList.add('static');
document.documentElement.classList.remove('no-js');

/* ---------- config ---------- */
const ELECTION = new Date('2027-08-05T07:00:00-05:00'); // Polls open 7am CT, Thu Aug 5 2027
const TZ = 'America/Chicago';

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return; e.preventDefault();
  nav.classList.remove('is-open');
  lenis ? lenis.scrollTo(el, { offset: -60 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* ---------- nav ---------- */
const nav = $('.nav');
const onScroll = () => nav.classList.toggle('is-solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$('.burger')?.addEventListener('click', () => nav.classList.toggle('is-open'));
const links = $$('.nav ul a');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(l => l.classList.toggle('is-on', l.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach(s => spy.observe(s));

/* ---------- clock + countdown ---------- */
const fmtTime = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
const fmtDay = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long' });
function tick() {
  const now = new Date();
  const c = $('#hud-clock'); if (c) c.textContent = fmtTime.format(now) + ' CT';
  const d = $('#hud-day'); if (d) d.textContent = fmtDay.format(now);
  let ms = ELECTION - now; if (ms < 0) ms = 0;
  const days = Math.floor(ms / 864e5), hrs = Math.floor(ms / 36e5) % 24, min = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
  const h = $('#hud-days'); if (h) h.textContent = days.toLocaleString() + ' days';
  const set = (id, v) => { const el = $(id); if (el) el.textContent = String(v).padStart(2, '0'); };
  set('#c-d', days); set('#c-h', hrs); set('#c-m', min); set('#c-s', sec);
}
tick(); setInterval(tick, 1000);

/* ---------- add to calendar (.ics) ---------- */
$$('[data-ics]').forEach(b => b.addEventListener('click', () => {
  const [date, title] = b.dataset.ics.split('|');
  const d = date.replace(/-/g, '');
  const next = new Date(date + 'T12:00:00'); next.setDate(next.getDate() + 1);
  const d2 = next.toISOString().slice(0, 10).replace(/-/g, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RollinHorton//Election//EN', 'BEGIN:VEVENT',
    'UID:' + d + '-' + Math.random().toString(36).slice(2) + '@rollinhorton', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
    'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + d2, 'SUMMARY:' + title,
    'DESCRIPTION:Nashville Metro election. Check your polling place at govotetn.gov', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.ics'; a.click();
}));

/* ---------- bills filter ---------- */
const fbtns = $$('.filters button');
fbtns.forEach(b => b.addEventListener('click', () => {
  fbtns.forEach(x => x.classList.toggle('is-on', x === b));
  const f = b.dataset.f;
  $$('.bill').forEach(c => c.classList.toggle('is-hide', f !== 'all' && !c.dataset.t.split(' ').includes(f)));
  window.ScrollTrigger && ScrollTrigger.refresh();
}));

/* ---------- data center steps ---------- */
const dc = $('.dc'), steps = $$('.step'), figs = $$('.dc__media figure');
let si = 0, stimer = null;
function showStep(i) {
  si = i; steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
  figs.forEach((f, k) => {
    f.classList.toggle('is-on', k === i);
    const v = $('video', f); if (v) { if (k === i) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); }
  });
  dc.classList.toggle('is-passed', i >= 2);
  steps.forEach(s => { const bar = $('.bar i', s); if (bar) { bar.style.transition = 'none'; bar.style.width = '0'; } });
  const bar = $('.bar i', steps[i]);
  if (bar && !reduce) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 6s linear'; bar.style.width = '100%'; }));
}
function autoplay() { clearInterval(stimer); if (!reduce) stimer = setInterval(() => showStep((si + 1) % steps.length), 6000); }
steps.forEach((s, i) => s.addEventListener('click', () => { showStep(i); autoplay(); }));
if (dc) {
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { showStep(si); autoplay(); } else clearInterval(stimer);
  }), { threshold: .3 }).observe(dc);
}

/* ---------- reels ---------- */
const reels = $$('.reel video');
const rio = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target; if (e.isIntersecting) { v.play().catch(() => {}); } else { v.pause(); }
}), { threshold: .55 });
reels.forEach(v => { v.muted = true; rio.observe(v); });
$$('.reel__snd').forEach(b => b.addEventListener('click', () => {
  const v = $('video', b.closest('.reel')); const on = v.muted;
  reels.forEach(x => { x.muted = true; x.closest('.reel').classList.remove('is-loud'); });
  if (on) { v.muted = false; v.currentTime = 0; v.play(); b.closest('.reel').classList.add('is-loud'); }
}));
const track = $('.reels');
$$('.reels__nav button').forEach(b => b.addEventListener('click', () => track.scrollBy({ left: (b.dataset.d === 'n' ? 1 : -1) * track.clientWidth * .8, behavior: 'smooth' })));

/* ---------- youtube lite ---------- */
$$('.tv').forEach(t => t.addEventListener('click', () => {
  const th = $('.tv__thumb', t); if (th.querySelector('iframe')) return;
  th.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${t.dataset.yt}?autoplay=1&rel=0${t.dataset.start ? '&start=' + t.dataset.start : ''}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${t.querySelector('h3').textContent}"></iframe>`;
}));

/* ---------- award tilt ---------- */
if (matchMedia('(hover:hover)').matches && !reduce) $$('.award').forEach(a => {
  a.addEventListener('pointermove', e => {
    const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    a.style.transform = `rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 8}deg)`;
    a.style.setProperty('--mx', x * 100 + '%'); a.style.setProperty('--my', y * 100 + '%');
  });
  a.addEventListener('pointerleave', () => { a.style.transform = ''; });
});

/* ---------- cursor ---------- */
const cur = $('.cursor');
if (cur && matchMedia('(hover:hover)').matches && !reduce) {
  let x = 0, y = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; });
  (function loop() { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`; requestAnimationFrame(loop); })();
  $$('a,button,.tv,.step,.reel').forEach(el => { el.addEventListener('pointerenter', () => cur.classList.add('is-big')); el.addEventListener('pointerleave', () => cur.classList.remove('is-big')); });
} else if (cur) cur.remove();

/* ---------- count up ---------- */
function countUp(el) {
  const to = parseFloat(el.dataset.to), dec = (el.dataset.to.split('.')[1] || '').length, dur = 1800, t0 = performance.now();
  const pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  (function step(t) {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    el.innerHTML = pre + (to * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}
const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { reduce ? (e.target.innerHTML = (e.target.dataset.pre || '') + Number(e.target.dataset.to).toLocaleString() + (e.target.dataset.suf || '')) : countUp(e.target); cio.unobserve(e.target); } }), { threshold: .6 });
$$('[data-to]').forEach(el => cio.observe(el));
const inio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); inio.unobserve(e.target); } }), { threshold: .35 });
$$('.map,.asphalt').forEach(el => inio.observe(el));

/* ---------- district street map (hero) ---------- */
const svg = $('.hero__map svg');
if (svg && !reduce) {
  const main = $$('path.p, path.m', svg);
  main.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.dataset.l = L; });
  const bd = $('path.bd', svg); if (bd) { const L = bd.getTotalLength(); bd.style.strokeDasharray = L; bd.style.strokeDashoffset = L; bd.dataset.l = L; }
  if (window.gsap) {
    gsap.to(main, { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut', stagger: { each: .004, from: 'random' }, delay: .2 });
    if (bd) gsap.to(bd, { strokeDashoffset: 0, duration: 3.2, ease: 'power2.inOut', delay: .8 });
  }
  // light trails along major roads
  const trails = main.filter(p => +p.dataset.l > 160).sort(() => Math.random() - .5).slice(0, 26);
  const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g'); g.setAttribute('class', 'trails'); svg.appendChild(g);
  trails.forEach((p, i) => {
    const t = document.createElementNS(ns, 'path'); t.setAttribute('d', p.getAttribute('d'));
    t.setAttribute('class', i % 4 === 0 ? 'tr tr--r' : 'tr'); const L = +p.dataset.l;
    t.style.strokeDasharray = `60 ${L}`; t.style.strokeDashoffset = L + 60; g.appendChild(t);
    t.animate([{ strokeDashoffset: L + 60 }, { strokeDashoffset: 0 }], { duration: 3000 + Math.random() * 5000, delay: 2400 + Math.random() * 4000, iterations: Infinity, easing: 'linear' });
  });
} else if (svg) { $$('path', svg).forEach(p => { p.style.strokeDashoffset = 0; }); }

/* ---------- GSAP reveals ---------- */
if (window.gsap && window.ScrollTrigger && !reduce) {
  gsap.registerPlugin(ScrollTrigger);
  // split h2 into words
  $$('.h2').forEach(h => {
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { frag.append(w); return; } const o = document.createElement('span'); o.className = 'w'; const i = document.createElement('span'); i.textContent = w; o.append(i); frag.append(o); });
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && !c.classList.contains('w')) {
        if (c.tagName === 'BR') return; const o = document.createElement('span'); o.className = 'w'; c.replaceWith(o); o.append(c);
      }
    });
    walk(h);
    gsap.from($$('.w > *', h), { yPercent: 110, duration: .9, ease: 'power4.out', stagger: .05, scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  $$('.rv').forEach(el => gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  gsap.utils.toArray('.bills .bill').forEach((b, i) => gsap.from(b, { y: 50, opacity: 0, duration: .8, ease: 'power3.out', delay: (i % 3) * .08, scrollTrigger: { trigger: b, start: 'top 92%' } }));

  // hero intro
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from('.hero__name span', { yPercent: 100, opacity: 0, duration: 1.1, stagger: .06 }, .2)
    .from('.hero__portrait', { clipPath: 'inset(100% 0 0 0)', duration: 1.4, ease: 'power3.inOut' }, .5)
    .from('.hero__copy > *', { y: 30, opacity: 0, duration: .9, stagger: .08 }, 1.1)
    .from('.chip', { x: 40, opacity: 0, duration: .9, stagger: .1 }, 1.3)
    .from('.hud > div', { y: 30, opacity: 0, duration: .8, stagger: .06 }, 1.4);

  // hero parallax
  if (innerWidth > 860) {
    gsap.to('.hero__name', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__portrait', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__map', { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  // photo wall rows drift
  $$('.wall__row').forEach((r, i) => gsap.fromTo(r, { x: i % 2 ? -260 : 0 }, { x: i % 2 ? 0 : -260, ease: 'none', scrollTrigger: { trigger: '.wall', start: 'top bottom', end: 'bottom top', scrub: true } }));
  // kids photos float
  $$('.kids__media .ph').forEach((p, i) => gsap.fromTo(p, { y: i ? 60 : 0 }, { y: i ? -40 : -20, ease: 'none', scrollTrigger: { trigger: '.kids', start: 'top bottom', end: 'bottom top', scrub: true } }));
  addEventListener('load', () => ScrollTrigger.refresh());
} else {
  $$('.rv').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
}
})();
