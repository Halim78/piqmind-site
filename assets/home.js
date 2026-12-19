// Fait apparaître les sections au défilement.
(function () {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  items.forEach((el) => io.observe(el));
})();

// Démo du hero : les écrans défilent seuls, ou au clic sur un onglet.
(function () {
  const demo = document.querySelector('.demo');
  if (!demo) return;
  const imgs = demo.querySelectorAll('.phone img');
  const tabs = demo.querySelectorAll('[role="tab"]');
  const DELAY = 4000;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, timer;

  function show(n) {
    i = (n + imgs.length) % imgs.length;
    imgs.forEach((im, k) => { im.classList.toggle('on', k === i); if (k === i) im.loading = 'eager'; });
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      t.tabIndex = k === i ? 0 : -1;
      // Relance la barre de progression
      t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    });
  }
  function play() { clearInterval(timer); if (!calme) timer = setInterval(() => show(i + 1), DELAY); }

  demo.style.setProperty('--demo-ms', DELAY + 'ms');
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => { show(k); play(); });
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        show(i + (e.key === 'ArrowRight' ? 1 : -1)); tabs[i].focus(); play();
      }
    });
  });
  demo.addEventListener('mouseenter', () => { clearInterval(timer); demo.classList.add('paused'); });
  demo.addEventListener('mouseleave', () => { demo.classList.remove('paused'); play(); });
  show(0); play();
})();

// Compteur animé (≈ 1 000 livres) et texte tapé dans la démo de demande de livre.
(function () {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = new Intl.NumberFormat('fr-FR');
  const watch = (els, fn) => {
    if (!('IntersectionObserver' in window) || calme) { els.forEach((el) => fn(el, true)); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), { threshold: 0.5 });
    els.forEach((el) => io.observe(el));
  };

  watch(document.querySelectorAll('.count'), (el, now) => {
    const to = +el.dataset.count;
    if (now) { el.textContent = fmt.format(to); return; }
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  watch(document.querySelectorAll('.typed:not(.ask-demo .typed)'), (el, now) => {
    const txt = el.dataset.text;
    if (now) { el.textContent = txt; return; }
    const type = () => {
      el.textContent = '';
      let i = 0;
      const id = setInterval(() => { el.textContent = txt.slice(0, ++i); if (i >= txt.length) clearInterval(id); }, 55);
    };
    setTimeout(() => { type(); setInterval(type, 7000); }, +(el.dataset.delay || 0));
  });
})();

// Lecteur audio de démonstration : vrai extrait, choix de la voix, texte qui suit la lecture.
(function () {
  const pl = document.getElementById('extrait');
  if (!pl) return;
  const audio = pl.querySelector('audio');
  const btn = pl.querySelector('.pl-btn');
  const bar = pl.querySelector('.pl-bar');
  const fill = bar.querySelector('span');
  const cur = pl.querySelector('.pl-cur');
  const dur = pl.querySelector('.pl-dur');
  const voices = pl.querySelectorAll('.pl-voices button');
  const box = pl.querySelector('.pl-text');

  // Découpe le texte en mots ; chaque mot reçoit sa position (en part du texte) pour suivre la voix.
  const words = box.textContent.trim().split(/\s+/);
  const total = words.join(' ').length;
  let acc = 0;
  box.textContent = '';
  const spans = words.map((w) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w;
    s.dataset.at = acc / total;
    acc += w.length + 1;
    box.append(s, ' ');
    return s;
  });

  const fmt = (t) => (isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00');
  let last = -1;
  function sync() {
    const d = audio.duration || 0, p = d ? audio.currentTime / d : 0;
    fill.style.width = p * 100 + '%';
    bar.setAttribute('aria-valuenow', Math.round(p * 100));
    cur.textContent = fmt(audio.currentTime);
    // On décale très légèrement : la voix marque une petite pause au début.
    const q = Math.max(0, (p - 0.01) / 0.98);
    let idx = spans.findIndex((s) => +s.dataset.at > q) - 1;
    if (idx < -1) idx = spans.length - 1;
    if (idx !== last) {
      spans.forEach((s, k) => { s.classList.toggle('lu', k < idx); s.classList.toggle('now', k === idx); });
      const el = spans[idx];
      if (el) box.scrollTo({ top: el.offsetTop - box.offsetTop - 40, behavior: 'smooth' });
      last = idx;
    }
  }

  btn.addEventListener('click', () => {
    pl.classList.add('touched');
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  });
  audio.addEventListener('play', () => { pl.classList.add('playing'); btn.setAttribute('aria-label', 'Mettre l’extrait en pause'); });
  audio.addEventListener('pause', () => { pl.classList.remove('playing'); btn.setAttribute('aria-label', 'Reprendre l’extrait'); });
  audio.addEventListener('ended', () => { audio.currentTime = 0; last = -1; sync(); });
  audio.addEventListener('timeupdate', sync);
  audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });

  // Choix de la voix : garde l'endroit où on en était.
  voices.forEach((v) => v.addEventListener('click', () => {
    if (v.getAttribute('aria-checked') === 'true') return;
    voices.forEach((o) => o.setAttribute('aria-checked', o === v ? 'true' : 'false'));
    const p = audio.duration ? audio.currentTime / audio.duration : 0;
    const wasPlaying = !audio.paused;
    audio.src = v.dataset.src;
    audio.addEventListener('loadedmetadata', function once() {
      audio.removeEventListener('loadedmetadata', once);
      audio.currentTime = p * audio.duration;
      if (wasPlaying) audio.play().catch(() => {});
    });
    audio.load();
  }));

  // Avancer ou reculer en touchant la barre, ou avec les flèches du clavier.
  const seek = (p) => {
    p = Math.min(1, Math.max(0, p));
    if (audio.duration) { audio.currentTime = p * audio.duration; sync(); }
    else { audio.addEventListener('loadedmetadata', () => { audio.currentTime = p * audio.duration; }, { once: true }); audio.load(); }
  };
  bar.addEventListener('click', (e) => { const r = bar.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); });
  bar.addEventListener('keydown', (e) => {
    if (!audio.duration) return;
    if (e.key === 'ArrowRight') seek((audio.currentTime + 5) / audio.duration);
    if (e.key === 'ArrowLeft') seek((audio.currentTime - 5) / audio.duration);
  });
})();

// Démo « Demander un livre » : les champs se remplissent, une main clique sur Envoyer,
// un fil en pointillé relie la demande à la notification, qui apparaît.
(function () {
  const demo = document.querySelector('.ask-demo');
  if (!demo) return;
  const fields = demo.querySelectorAll('.typed');
  const lbl = demo.querySelector('.ask-lbl');
  const LBL = lbl.textContent, SENT = 'Demande envoyée ✓';
  const STEPS = ['is-hand', 'is-click', 'is-sent', 'is-link', 'is-notif', 'is-out'];

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    fields.forEach((f) => { f.textContent = f.dataset.text; });
    lbl.textContent = SENT;
    demo.classList.add('is-sent', 'is-link', 'is-notif');
    return;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const type = async (el) => {
    const txt = el.dataset.text;
    for (let i = 1; i <= txt.length; i++) { el.textContent = txt.slice(0, i); await wait(55); }
  };

  async function cycle() {
    demo.classList.remove(...STEPS);
    fields.forEach((f) => { f.textContent = ''; });
    lbl.textContent = LBL;
    await wait(400);
    for (const f of fields) { await type(f); await wait(250); }
    demo.classList.add('is-hand');                 // la main arrive sur le bouton
    await wait(750);
    demo.classList.add('is-click');                // clic
    await wait(220);
    demo.classList.remove('is-click');
    demo.classList.add('is-sent');
    lbl.textContent = SENT;
    await wait(350);
    demo.classList.add('is-link');                 // le fil se dessine
    await wait(800);
    demo.classList.add('is-notif');                // la notification apparaît
    await wait(3200);
    demo.classList.add('is-out');                  // tout s'efface, puis on recommence
    await wait(700);
    cycle();
  }

  let started = false;
  const start = () => { if (!started) { started = true; cycle(); } };
  if (!('IntersectionObserver' in window)) { start(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect(); } }, { threshold: 0.4 });
  io.observe(demo);
})();
