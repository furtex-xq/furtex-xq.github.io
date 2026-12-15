/* Financial Intelligence — простое SPA без сборки. Контент лежит в content/*.js */
(function () {
  const MODULES = window.MODULES || [];
  const EXTRAS = window.EXTRAS || {};
  const app = document.getElementById('app');

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fi.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('fi.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const progress = () => store.get('progress', {});
  const setLesson = (id, patch) => { const p = progress(); p[id] = Object.assign({}, p[id], patch); store.set('progress', p); };
  const isDone = (id) => !!(progress()[id] || {}).done;

  function markStudyDay() {
    const days = store.get('days', []);
    const today = new Date().toISOString().slice(0, 10);
    if (!days.includes(today)) { days.push(today); store.set('days', days.slice(-400)); }
  }
  function streak() {
    const days = new Set(store.get('days', []));
    let n = 0; const d = new Date();
    if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
    while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  const allLessons = () => MODULES.flatMap(m => m.lessons.map(l => ({ m, l })));
  const totalLessons = () => allLessons().length;
  const doneLessons = () => allLessons().filter(x => isDone(x.l.id)).length;
  const modDone = (m) => m.lessons.filter(l => isDone(l.id)).length;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n, d = 0) => isFinite(n) ? Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—';
  const eur = (n) => '€' + fmt(Math.round(n));

  // ---------- router ----------
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    document.querySelectorAll('.nav a').forEach(a => {
      const t = a.getAttribute('href').replace(/^#\/?/, '');
      a.classList.toggle('active', (t === '' && parts.length === 0) || (t && parts[0] === t) || (t === 'course' && (parts[0] === 'module' || parts[0] === 'lesson')));
    });
    document.getElementById('nav').classList.remove('open');
    window.scrollTo(0, 0);
    const [p0, p1] = parts;
    if (!p0) return home();
    if (p0 === 'course') return course();
    if (p0 === 'module') return moduleView(p1);
    if (p0 === 'lesson') return lessonView(p1);
    if (p0 === 'plan') return plan();
    if (p0 === 'tools') return tools();
    if (p0 === 'books') return books();
    if (p0 === 'glossary') return glossary();
    home();
  }

  // ---------- анимации ----------
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let quiet = false;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('in');
      if (el.dataset.count != null) countUp(el);
      if (el.dataset.w != null) el.style.width = el.dataset.w;
      if (el.matches('.lesson-body > .formula')) typeOut(el);
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;

  function countUp(el) {
    const target = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', prefix = el.dataset.prefix || '';
    if (reduce || !isFinite(target)) return;
    const dur = 1100, t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = prefix + Math.round(target * e).toLocaleString('ru-RU') + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function typeOut(el) {
    if (reduce || el.dataset.typed) return; el.dataset.typed = 1;
    const full = el.textContent; el.classList.add('typing'); el.textContent = '';
    const caret = document.createElement('span'); caret.className = 'caret'; caret.innerHTML = '&nbsp;';
    const txt = document.createTextNode(''); el.append(txt, caret);
    let i = 0; const step = Math.max(1, Math.round(full.length / 70));
    const t = setInterval(() => { i += step; txt.data = full.slice(0, i); if (i >= full.length) { clearInterval(t); setTimeout(() => caret.remove(), 1200); } }, 18);
  }

  // ---------- живые формулы внутри лекций ----------
  const LIVE = {
    'l2-compound': { t: 'Покрути сам: сложный процент', f: [['p', 'Вкладываю в месяц, €', 50, 1000, 200, 50], ['r', 'Доходность, %', 1, 15, 8, .5], ['y', 'Лет', 1, 45, 20, 1]],
      calc: v => { const r = v.r / 1200; let b = 0; for (let i = 0; i < v.y * 12; i++) b = b * (1 + r) + v.p; const inv = v.p * 12 * v.y; return `Через ${v.y} лет: <b>${eur(b)}</b><br>Из них твоих — ${eur(inv)}, а <span class="good">${eur(b - inv)}</span> заработал сложный процент.`; } },
    'l2-reinvest': { t: 'Правило 72 в действии', f: [['r', 'Доходность, %', 1, 30, 9, .5]],
      calc: v => `Удвоение примерно за <b>${fmt(72 / v.r, 1)} лет</b>. За 30 лет деньги вырастут примерно в <b>${fmt(Math.pow(1 + v.r / 100, 30), 1)}×</b>.` },
    'l3-runway': { t: 'Сколько протянет стартап?', f: [['c', 'Деньги на счёте, тыс. €', 10, 1000, 300, 10], ['e', 'Расходы в месяц, тыс. €', 5, 200, 60, 5], ['v', 'Выручка в месяц, тыс. €', 0, 200, 20, 5]],
      calc: v => { const b = v.e - v.v; return b <= 0 ? `Net burn = 0 — <span class="good"><b>безубыточность</b></span>, runway бесконечен 🎉` : `Net burn: €${fmt(b)}k в месяц → runway <b>${fmt(v.c / b, 1)} мес</b>${v.c / b < 6 ? ' — <span class="bad">режим выживания!</span>' : v.c / b >= 12 ? ' — <span class="good">можно спокойно расти</span>' : ' — пора искать деньги'}`; } },
    'l8-unit': { t: 'Здорова ли модель?', f: [['a', 'Чек в месяц, €', 5, 300, 50, 5], ['m', 'Маржа, %', 10, 95, 80, 5], ['ch', 'Отток в месяц, %', .5, 20, 4, .5], ['cac', 'CAC, €', 10, 3000, 250, 10]],
      calc: v => { const ltv = v.a * v.m / 100 * (100 / v.ch), k = ltv / v.cac; return `LTV = <b>${eur(ltv)}</b> · LTV/CAC = <b class="${k >= 3 ? 'good' : k < 1 ? 'bad' : ''}">${fmt(k, 1)}×</b><br>${k >= 3 ? '✅ Масштабируй!' : k >= 1 ? '⚠️ На грани — чини цену или отток.' : '❌ Каждый клиент в минус.'}`; } },
    'l7-leverage': { t: 'Плечо: прибыль и убыток', f: [['l', 'Плечо (актив / свои деньги)', 1, 10, 4, .5], ['ret', 'Доходность актива, %', -30, 30, 10, 1], ['i', 'Ставка по долгу, %', 0, 15, 6, .5]],
      calc: v => { const roe = v.ret * v.l - v.i * (v.l - 1); return `Без плеча: <b>${fmt(v.ret, 1)}%</b> · с плечом: <b class="${roe >= 0 ? 'good' : 'bad'}">${fmt(roe, 1)}%</b>${roe <= -100 ? '<br><span class="bad">💥 Ты потерял все свои деньги.</span>' : ''}`; } },
    'l5-equity': { t: 'Размытие доли по раундам', f: [['n', 'Сколько раундов', 1, 6, 3, 1], ['d', 'Отдаём за раунд, %', 5, 35, 20, 1]],
      calc: v => { let sh = 100, rows = []; for (let k = 1; k <= v.n; k++) { sh *= (1 - v.d / 100); rows.push(`R${k}: ${fmt(sh, 1)}%`); } return `Твоя доля после ${v.n} раундов: <b>${fmt(sh, 1)}%</b><br><span style="color:var(--muted)">${rows.join(' → ')}</span>`; } },
    'l8-margins': { t: 'Точка безубыточности', f: [['fx', 'Постоянные затраты в месяц, €', 1000, 100000, 30000, 1000], ['pr', 'Цена, €', 5, 500, 50, 5], ['vc', 'Переменные на клиента, €', 0, 200, 10, 1]],
      calc: v => v.pr <= v.vc ? '<span class="bad">Цена ниже переменных затрат — каждая продажа в минус.</span>' : `Нужно <b>${fmt(Math.ceil(v.fx / (v.pr - v.vc)))} клиентов</b>, чтобы выйти в ноль.` },
    'l1-roi': { t: 'ROI и годовая доходность', f: [['inv', 'Вложил, €', 100, 50000, 10000, 100], ['ret', 'Получил обратно, €', 0, 100000, 16000, 100], ['y', 'За сколько лет', 1, 20, 3, 1]],
      calc: v => { const roi = (v.ret - v.inv) / v.inv; const ann = v.ret > 0 ? Math.pow(v.ret / v.inv, 1 / v.y) - 1 : -1; return `ROI = <b class="${roi >= 0 ? 'good' : 'bad'}">${fmt(roi * 100, 1)}%</b> · в год ≈ <b>${fmt(ann * 100, 1)}%</b>`; } }
  };
  function liveHTML(id) {
    const L = LIVE[id]; if (!L) return '';
    return `<div class="live" id="live"><div class="lt">✏️ ${L.t}</div>${L.f.map(([k, lbl, mn, mx, val, st]) => `<label>${lbl}<b id="lv-${k}">${fmt(val, st < 1 ? 1 : 0)}</b><input type="range" data-k="${k}" min="${mn}" max="${mx}" step="${st}" value="${val}"></label>`).join('')}<div class="out" id="live-out"></div></div>`;
  }
  function wireLive(id) {
    const L = LIVE[id], box = document.getElementById('live'); if (!L || !box) return;
    const run = () => { const v = {}; box.querySelectorAll('input').forEach(i => { v[i.dataset.k] = parseFloat(i.value); document.getElementById('lv-' + i.dataset.k).textContent = fmt(+i.value, +i.step < 1 ? 1 : 0); }); document.getElementById('live-out').innerHTML = L.calc(v); };
    box.querySelectorAll('input').forEach(i => i.addEventListener('input', run)); run();
  }
  function lessonCards(l) {
    const text = (l.body + (l.takeaways || []).join(' ')).replace(/<[^>]+>/g, ' ').toLowerCase();
    const terms = (EXTRAS.glossary || []).filter(g => { const t = g.t.split(' (')[0].toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return t.length > 2 && new RegExp('(^|[^\\p{L}])' + t + '($|[^\\p{L}])', 'u').test(text); }).slice(0, 6);
    if (terms.length < 2) return '';
    return `<div class="box"><h3>🃏 Карточки для повторения</h3><p style="color:var(--muted);margin:0 0 6px;font-size:.9rem">Вспомни определение, потом нажми на карточку.</p>
      <div class="flips">${terms.map(g => `<div class="flip"><div class="flip-in"><div class="flip-f"><div class="k">Что такое…</div><div style="font-size:1.3rem;font-weight:700">${esc(g.t)}</div></div><div class="flip-b"><div class="ans">${esc(g.t)}</div><div>${esc(g.d)}</div></div></div></div>`).join('')}</div></div>`;
  }

  function enhance() {
    if (quiet) { quiet = false; app.querySelectorAll('.progress > span').forEach(s => { s.style.width = s.dataset.w || s.style.width; }); app.querySelectorAll('.tl-item,.reveal,.grow').forEach(x => x.classList.add('in')); return; }
    app.classList.remove('page-enter'); void app.offsetWidth; app.classList.add('page-enter');
    // плавное появление блоков
    const sel = '.card, .box, .stat, .lesson-body > h2, .lesson-body > p, .lesson-body > ul, .lesson-body > ol, .lesson-body table, .lesson-body > .formula, .lesson-body > .callout, .lesson-body > .scenario-grid, .lesson-list li, .callout, .tool';
    let i = 0;
    app.querySelectorAll(sel).forEach(el => {
      if (el.closest('.reveal') && el.closest('.reveal') !== el) return;
      el.classList.add('reveal');
      el.style.setProperty('--d', Math.min(i++ % 6, 6) * 0.06 + 's');
      io ? io.observe(el) : el.classList.add('in');
    });
    const HAND = { warn: 'Осторожно!', ok: 'Совет', info: 'Интересно' };
    app.querySelectorAll('.lesson-body .callout').forEach(c => { const k = ['warn', 'ok', 'info'].find(x => c.classList.contains(x)); c.dataset.hand = HAND[k] || 'Запомни!'; });
    app.querySelectorAll('.lesson-body table').forEach(t => t.querySelectorAll('tr').forEach((tr, k) => { tr.style.transitionDelay = Math.min(k, 12) * 0.07 + 's'; }));
    app.querySelectorAll('.flip').forEach(f => f.addEventListener('click', () => f.classList.toggle('on')));
    app.querySelectorAll('.tl-item').forEach((el, k) => { el.style.setProperty('--d', k * 0.08 + 's'); io ? io.observe(el) : el.classList.add('in'); });
    // счётчики
    app.querySelectorAll('.stat .v').forEach(el => {
      if (el.closest('.tool')) return;
      const m = el.textContent.trim().match(/^([^\d]*)(\d[\d\s]*)(.*)$/);
      if (!m || el.textContent.includes('/')) return;
      el.dataset.prefix = m[1]; el.dataset.count = m[2].replace(/\s/g, ''); el.dataset.suffix = m[3];
      el.textContent = m[1] + '0' + m[3];
      io ? io.observe(el) : countUp(el);
    });
    // прогресс-бары
    app.querySelectorAll('.progress > span').forEach(s => {
      s.dataset.w = s.style.width; s.style.width = '0';
      io ? io.observe(s) : (s.style.width = s.dataset.w);
    });
    app.querySelectorAll('.bar span.grow').forEach(s => io ? io.observe(s) : s.classList.add('in'));
    // свечение и наклон карточек за курсором
    if (!reduce) app.querySelectorAll('a.card').forEach(c => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        c.style.transform = `perspective(800px) rotateX(${(y / r.height - .5) * -5}deg) rotateY(${(x / r.width - .5) * 5}deg) translateY(-3px)`;
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
  }
  new MutationObserver(() => requestAnimationFrame(enhance)).observe(app, { childList: true });

  function confetti(n = 90) {
    if (reduce) return;
    const colors = ['#e0b45a', '#f3d08a', '#4fc08d', '#6aa8ff', '#ef6f6c', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
      c.style.setProperty('--rot', (Math.random() * 1080 - 540) + 'deg');
      c.style.setProperty('--t', (1.8 + Math.random() * 1.6) + 's');
      c.style.animationDelay = Math.random() * 0.4 + 's';
      if (Math.random() > .5) c.style.borderRadius = '50%';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  function level(done) {
    const L = [[0, '🌱 Новичок'], [4, '📘 Ученик'], [10, '📊 Аналитик'], [16, '💹 Инвестор'], [22, '🏛️ Владелец'], [28, '🚀 Стратег'], [totalLessons(), '👑 Финансовый интеллект']];
    let cur = L[0][1]; L.forEach(([n, t]) => { if (done >= n) cur = t; }); return cur;
  }
  function celebrateIfModuleDone(m, wasDone) {
    if (!wasDone && modDone(m) === m.lessons.length) { confetti(160); toast(`Модуль «${m.title}» пройден! 🎉`); }
  }

  // полоса чтения и кнопка «наверх»
  const readBar = document.createElement('div'); readBar.className = 'read-bar'; document.body.appendChild(readBar);
  const topBtn = document.createElement('button'); topBtn.className = 'to-top'; topBtn.textContent = '↑'; topBtn.setAttribute('aria-label', 'Наверх');
  topBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' }); document.body.appendChild(topBtn);
  window.addEventListener('scroll', () => {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    const frac = max > 0 ? h.scrollTop / max : 0;
    readBar.style.width = (location.hash.startsWith('#/lesson') ? frac * 100 : 0) + '%';
    const tl = document.getElementById('timeLeft');
    if (tl) { const L = allLessons().find(x => location.hash.endsWith('/' + x.l.id)); if (L) { const m = Math.ceil((L.l.minutes || 15) * (1 - frac)); tl.textContent = frac > 0.97 ? 'дочитал! 🎉' : frac > 0.02 ? `осталось ~${m} мин` : ''; } }
    topBtn.classList.toggle('show', h.scrollTop > 600);
  }, { passive: true });
  window.addEventListener('hashchange', route);

  // ---------- тема: общий ключ 'theme' с главным сайтом furtex-xq.github.io ----------
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const themeBtn = document.getElementById('themeBtn');
  const isDark = () => { const d = document.documentElement.dataset.theme; return d ? d === 'dark' : sysDark.matches; };
  function syncTheme() {
    themeBtn.textContent = isDark() ? '☀️' : '🌙';
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = isDark() ? '#0d1117' : '#f7f3ea';
    if (location.hash.includes('tools')) { const cv = document.getElementById('c-chart'); if (cv && cv._pts) drawChart(cv, cv._pts); }
  }
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme();
  });
  sysDark.addEventListener && sysDark.addEventListener('change', syncTheme);
  window.addEventListener('storage', (e) => { if (e.key === 'theme') { if (e.newValue) document.documentElement.dataset.theme = e.newValue; else delete document.documentElement.dataset.theme; syncTheme(); } });
  syncTheme();
  const S = (n, o) => (window.sticker ? window.sticker(n, o) : '');
  document.getElementById('menuBtn').addEventListener('click', () => document.getElementById('nav').classList.toggle('open'));

  // ---------- views ----------
  function nextLesson() { return allLessons().find(x => !isDone(x.l.id)); }

  function home() {
    const done = doneLessons(), total = totalLessons();
    const nx = nextLesson();
    const quote = EXTRAS.quotes ? EXTRAS.quotes[new Date().getDate() % EXTRAS.quotes.length] : null;
    app.innerHTML = `
      <section class="hero">
        <div class="hero-bg"><span class="o o1"></span><span class="o o2"></span><span class="o o3"></span>

          <span class="floaty" style="right:22%;top:220px;animation-delay:-2s;font-size:1.6rem">📈</span>
          <span class="floaty" style="right:4%;top:260px;animation-delay:-4s;font-size:1.4rem">🪙</span>
        </div>
        <div class="hero-sticker">${S('piggy', { size: 170, cls: 'wiggle', rot: 8 })}</div>
        <div class="row"><div class="eyebrow">Billionaire Financial Intelligence</div><span class="level">${level(done)}</span></div>
        <h1>Учись думать о деньгах как <span class="shine">владелец бизнеса</span></h1>
        <p class="lead">${MODULES.length} модулей и ${total} лекций: от активов и пассивов до оценки компаний, M&amp;A и unit-экономики. В каждой лекции есть практика, тест и место для твоих заметок.</p>
        <div class="row" style="margin-top:22px">
          ${nx ? `<a class="btn primary pulse" href="#/lesson/${nx.l.id}">${done ? 'Продолжить' : 'Начать'}: ${esc(nx.l.title)} →</a>` : `<a class="btn primary" href="#/course">Курс пройден 🎉 Повторить</a>`}
          <a class="btn" href="#/plan">План на 3 года</a>
        </div>
      </section>
      <div class="ticker"><div class="ticker-track">${(() => { const f = ['<b>ROI</b> = (Доход − Вложение) / Вложение', '<b>LTV/CAC</b> ≥ 3', '<b>Runway</b> = Деньги / Net Burn', '<b>Правило 72</b>: 72 / % = лет до ×2', '<b>FCF</b> = Операционный поток − CapEx', '<b>ARR</b> = MRR × 12', '<b>Активы</b> = Долги + Капитал', '<b>Правило 40</b>: рост + маржа ≥ 40%', '<b>FV</b> = PV × (1 + r)ⁿ', '<b>Post-money</b> = Pre-money + Инвестиции']; return f.concat(f).map(x => `<span>${x}</span>`).join(''); })()}</div></div>
      <div class="stats">
        <div class="stat"><div class="v">${pct(done, total)}%</div><div class="l">курса пройдено</div><div class="progress" style="margin-top:10px"><span style="width:${pct(done, total)}%"></span></div></div>
        <div class="stat"><div class="v">${done}/${total}</div><div class="l">лекций завершено</div></div>
        <div class="stat"><div class="v">${streak()}</div><div class="l">дней подряд учёбы</div></div>
        <div class="stat"><div class="v">${avgQuiz()}</div><div class="l">средний результат тестов</div></div>
      </div>
      ${quote ? `<div class="callout"><em>«${esc(quote.t)}»</em><br><span style="color:var(--muted)">— ${esc(quote.a)}</span></div>` : ''}
      <h2>Модули</h2>
      ${moduleGrid()}
      <h2>Как заниматься</h2>
      <div class="grid">
        <div class="card">${S('bulb', { size: 64 })}<h3>30–45 минут в день</h3><p>Одна лекция в день лучше, чем пять в выходные. Регулярность — это тот же сложный процент, только для знаний.</p></div>
        <div class="card">${S('books', { size: 64, rot: -6 })}<h3>Всегда делай практику</h3><p>Каждая лекция заканчивается заданием. Считай на бумаге или в таблице: финансы понимаются руками, а не глазами.</p></div>
        <div class="card">${S('calculator', { size: 64, rot: 5 })}<h3>Проверяй в калькуляторах</h3><p>Сложный процент, runway, LTV/CAC, плечо и выручка SaaS — посчитай свои цифры в разделе «Калькуляторы».</p></div>
      </div>`;
  }

  function avgQuiz() {
    const p = progress(); const s = Object.values(p).filter(x => typeof x.score === 'number');
    if (!s.length) return '—';
    return Math.round(s.reduce((a, x) => a + x.score, 0) / s.length) + '%';
  }

  function moduleGrid() {
    return `<div class="grid">${MODULES.map((m, i) => {
      const d = modDone(m), t = m.lessons.length;
      return `<a class="card" href="#/module/${m.id}">
        <div class="meta"><span>Модуль ${i + 1}</span>${d === t ? '<span class="badge done">Пройден</span>' : `<span>${d}/${t}</span>`}</div>
        ${S(m.id, { size: 76 })}
        <h3>${esc(m.title)}</h3>
        <p>${esc(m.summary)}</p>
        <div class="progress"><span style="width:${pct(d, t)}%"></span></div>
      </a>`;
    }).join('')}</div>`;
  }

  function course() {
    app.innerHTML = `<div class="page-head">${S('trophy', { size: 100, cls: 'stamp' })}<div><div class="eyebrow">Программа</div><h1>Весь курс</h1></div></div>
      <p class="lead">Проходи модули по порядку: каждый следующий опирается на предыдущий. Модули 7–9 — «математика миллиардера»: инструменты и стратегия.</p>
      <div class="stats"><div class="stat"><div class="v">${pct(doneLessons(), totalLessons())}%</div><div class="l">общий прогресс</div><div class="progress" style="margin-top:10px"><span style="width:${pct(doneLessons(), totalLessons())}%"></span></div></div></div>
      ${moduleGrid()}
      <div class="row" style="margin-top:30px"><button class="btn small" id="resetBtn">Сбросить прогресс</button></div>`;
    document.getElementById('resetBtn').onclick = () => {
      if (confirm('Сбросить весь прогресс и результаты тестов? Заметки останутся.')) { store.set('progress', {}); route(); }
    };
  }

  function moduleView(id) {
    const mi = MODULES.findIndex(m => m.id === id);
    if (mi < 0) return course();
    const m = MODULES[mi];
    app.innerHTML = `
      <div class="crumbs"><a href="#/course">Курс</a> / Модуль ${mi + 1}</div>
      <div class="page-head">${S(m.id, { size: 110, cls: 'stamp' })}<h1>${esc(m.title)}</h1></div>
      <p class="lead">${esc(m.summary)}</p>
      ${m.goals ? `<div class="box"><h3>После модуля ты сможешь</h3><ul class="takeaways">${m.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
      <ul class="lesson-list">${m.lessons.map((l, i) => `
        <li><a href="#/lesson/${l.id}">
          <span class="num ${isDone(l.id) ? 'done' : ''}">${isDone(l.id) ? '✓' : i + 1}</span>
          <span class="t">${esc(l.title)}</span>
          <span class="m">${l.minutes || 15} мин</span>
        </a></li>`).join('')}
      </ul>
      <div class="lesson-nav">
        ${mi > 0 ? `<a class="btn" href="#/module/${MODULES[mi - 1].id}">← ${esc(MODULES[mi - 1].title)}</a>` : '<span></span>'}
        ${mi < MODULES.length - 1 ? `<a class="btn" href="#/module/${MODULES[mi + 1].id}">${esc(MODULES[mi + 1].title)} →</a>` : ''}
      </div>`;
  }

  function lessonView(id) {
    const list = allLessons();
    const idx = list.findIndex(x => x.l.id === id);
    if (idx < 0) return course();
    const { m, l } = list[idx];
    const mi = MODULES.indexOf(m);
    const li = m.lessons.indexOf(l);
    const prev = list[idx - 1], next = list[idx + 1];
    markStudyDay();

    app.innerHTML = `
      <article class="lesson">
        <div class="crumbs"><a href="#/course">Курс</a> / <a href="#/module/${m.id}">${esc(m.title)}</a> / Лекция ${li + 1}</div>
        <div class="lesson-head"><h1>${esc(l.title)}</h1>${S(m.id, { size: 96, cls: 'stamp', rot: (li % 2 ? 7 : -7) })}</div>
        <div class="row" style="color:var(--muted);font-size:.9rem;margin-bottom:10px">
          <span>⏱ ${l.minutes || 15} мин</span><span class="time-left" id="timeLeft"></span>
          <button class="fs-btn" id="fsBtn" title="Размер текста">Aa</button>
          ${isDone(l.id) ? '<span class="badge done">Пройдено</span>' : ''}
        </div>
        <div class="lesson-body">${l.body}</div>

        ${liveHTML(l.id)}
        ${l.takeaways ? `<div class="box note"><h3>Главное</h3><ul class="takeaways">${l.takeaways.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}
        ${l.practice ? `<div class="box" style="border-color:var(--gold)"><h3>🛠 Практика</h3>${l.practice}</div>` : ''}

        ${lessonCards(l)}
        ${l.quiz && l.quiz.length ? `<div class="box quiz"><h3>✅ Проверь себя</h3><div id="quiz"></div><div id="quizResult" style="margin-top:16px"></div></div>` : ''}

        <div class="box"><h3>📝 Мои заметки</h3>
          <textarea class="notes" id="notes" placeholder="Запиши своими словами, что понял, и как применишь это в своей жизни или бизнесе…">${esc(store.get('notes.' + l.id, ''))}</textarea>
          <div style="color:var(--muted);font-size:.8rem;margin-top:6px">Сохраняется автоматически в этом браузере.</div>
        </div>

        <div class="row"><button class="btn ${isDone(l.id) ? '' : 'primary'}" id="doneBtn">${isDone(l.id) ? '✓ Пройдено (снять отметку)' : 'Отметить как пройденную'}</button></div>

        <div class="lesson-nav">
          ${prev ? `<a class="btn" href="#/lesson/${prev.l.id}">← ${esc(prev.l.title)}</a>` : '<span></span>'}
          ${next ? `<a class="btn primary" href="#/lesson/${next.l.id}">${esc(next.l.title)} →</a>` : `<a class="btn primary" href="#/course">К курсу</a>`}
        </div>
      </article>`;

    wireLive(l.id);
    const FS = ['', 'fs-l', 'fs-xl'];
    document.getElementById('fsBtn').onclick = () => { const cur = store.get('fs', 0), nx = (cur + 1) % 3; store.set('fs', nx); FS.forEach(c => c && document.body.classList.remove(c)); if (FS[nx]) document.body.classList.add(FS[nx]); };
    const notes = document.getElementById('notes');
    notes.addEventListener('input', () => store.set('notes.' + l.id, notes.value));
    document.getElementById('doneBtn').onclick = () => {
      const was = isDone(l.id), modWas = modDone(m) === m.lessons.length;
      setLesson(l.id, { done: !was });
      if (!was) { confetti(60); toast('Лекция пройдена ✓'); celebrateIfModuleDone(m, modWas); }
      quiet = true; lessonView(id);
    };
    if (l.quiz && l.quiz.length) renderQuiz(l);
  }

  function renderQuiz(l) {
    const box = document.getElementById('quiz');
    const answers = {};
    box.innerHTML = l.quiz.map((q, qi) => `
      <div class="quiz-q">${qi + 1}. ${q.q}</div>
      <div class="opts">${q.options.map((o, oi) => `<button class="opt" data-q="${qi}" data-o="${oi}">${o}</button>`).join('')}</div>
      <div class="explain" id="ex${qi}">${q.explain || ''}</div>`).join('');
    box.querySelectorAll('.opt').forEach(btn => btn.addEventListener('click', () => {
      const qi = +btn.dataset.q, oi = +btn.dataset.o;
      if (qi in answers) return;
      answers[qi] = oi;
      const q = l.quiz[qi];
      box.querySelectorAll(`.opt[data-q="${qi}"]`).forEach(b => {
        b.disabled = true;
        if (+b.dataset.o === q.a) b.classList.add('right');
        else if (+b.dataset.o === oi) b.classList.add('wrong');
      });
      document.getElementById('ex' + qi).classList.add('show');
      if (Object.keys(answers).length === l.quiz.length) {
        const right = l.quiz.filter((q, i) => answers[i] === q.a).length;
        const score = Math.round(right / l.quiz.length * 100);
        const passed = score >= 60;
        const mod = MODULES.find(mm => mm.lessons.includes(l));
        const modWas = modDone(mod) === mod.lessons.length;
        setLesson(l.id, { score, done: passed || isDone(l.id) });
        if (passed) { confetti(score === 100 ? 140 : 70); celebrateIfModuleDone(mod, modWas); }
        document.getElementById('quizResult').innerHTML = `<div class="callout ${passed ? 'ok' : 'warn'}" style="display:flex;gap:16px;align-items:center">${passed ? S('trophy', { size: 70, cls: 'stamp' }) : ''}<div>
          Результат: <strong>${right} из ${l.quiz.length}</strong> (${score}%). ${passed ? 'Лекция засчитана ✓' : 'Перечитай лекцию и попробуй ещё раз.'}
          <div style="margin-top:10px"><button class="btn small" id="retry">Пройти тест заново</button></div></div></div>`;
        document.getElementById('retry').onclick = () => renderQuiz(l);
        const db = document.getElementById('doneBtn');
        if (passed && db) { db.textContent = '✓ Пройдено (снять отметку)'; db.classList.remove('primary'); }
      }
    }));
    document.getElementById('quizResult').innerHTML = '';
  }

  // ---------- plan ----------
  function plan() {
    const P = EXTRAS.plan || [];
    const checks = store.get('plan', {});
    app.innerHTML = `<div class="page-head">${S('map', { size: 100, cls: 'stamp' })}<div><div class="eyebrow">Дорожная карта</div><h1>Практический план на 3 года</h1></div></div>
      <p class="lead">Отмечай выполненные пункты: прогресс сохраняется. Ссылки ведут на нужные лекции.</p>
      <div class="timeline">${P.map((s, si) => {
        const all = s.tasks.length, d = s.tasks.filter((t, ti) => checks[si + '.' + ti]).length;
        return `<div class="tl-item ${d === all ? 'done' : ''}">
          <div class="eyebrow">${esc(s.period)}</div>
          <h3>${esc(s.title)}</h3>
          <div style="color:var(--muted);font-size:.9rem">${d}/${all} выполнено${s.links ? ' · ' + s.links.map(id => { const x = MODULES.find(m => m.id === id); return x ? `<a href="#/module/${x.id}">${esc(x.title)}</a>` : ''; }).join(', ') : ''}</div>
          <ul class="checklist">${s.tasks.map((t, ti) => `<li><input type="checkbox" data-k="${si}.${ti}" ${checks[si + '.' + ti] ? 'checked' : ''}><span>${t}</span></li>`).join('')}</ul>
        </div>`;
      }).join('')}</div>
      ${EXTRAS.direction ? `<h2>Самое перспективное направление</h2>${EXTRAS.direction}` : ''}`;
    app.querySelectorAll('.checklist input').forEach(cb => cb.addEventListener('change', () => {
      const c = store.get('plan', {}); c[cb.dataset.k] = cb.checked; store.set('plan', c);
      const y = window.scrollY; quiet = true; plan(); window.scrollTo(0, y);
      if (cb.checked) { const [si] = cb.dataset.k.split('.'); const s = EXTRAS.plan[si]; if (s.tasks.every((t, ti) => c[si + '.' + ti])) { confetti(120); toast(`Этап «${s.period}» выполнен! 🎉`); } }
    }));
  }

  // ---------- books ----------
  function books() {
    const B = EXTRAS.books || [];
    const read = store.get('books', {});
    app.innerHTML = `<div class="page-head">${S('books', { size: 100, cls: 'stamp' })}<div><div class="eyebrow">Библиотека</div><h1>Какие книги изучать</h1></div></div>
      <p class="lead">Читай по одной книге в месяц параллельно с курсом. После каждой — запиши 5 идей, которые применишь.</p>
      <div class="grid">${B.map((b, i) => `
        <div class="card"><div class="book">
          <div class="cover" style="background:${b.color};color:${b.ink || '#fff'}">${esc(b.en)}</div>
          <div>
            <h3 style="margin-top:0">${esc(b.ru)}</h3>
            <div style="color:var(--muted);font-size:.85rem;margin-bottom:6px">${esc(b.author)}</div>
            <p style="margin-bottom:8px">${esc(b.why)}</p>
            ${b.lesson ? `<a href="#/lesson/${b.lesson}" class="btn small">Конспект ${isDone(b.lesson) ? '✓' : '→'}</a>` : ''}
          </div></div>
          ${b.ideas ? `<details><summary style="cursor:pointer;color:var(--gold-2)">Ключевые идеи</summary><ul>${b.ideas.map(x => `<li style="color:var(--muted);font-size:.93rem">${esc(x)}</li>`).join('')}</ul></details>` : ''}
          <label style="display:flex;gap:8px;align-items:center;margin-top:12px;color:var(--muted);font-size:.9rem"><input type="checkbox" data-b="${i}" ${read[i] ? 'checked' : ''} style="accent-color:var(--gold)"> Прочитано</label>
        </div>`).join('')}</div>`;
    app.querySelectorAll('[data-b]').forEach(cb => cb.addEventListener('change', () => {
      const r = store.get('books', {}); r[cb.dataset.b] = cb.checked; store.set('books', r);
    }));
  }

  // ---------- glossary ----------
  function glossary() {
    const G = (EXTRAS.glossary || []).slice().sort((a, b) => a.t.localeCompare(b.t));
    app.innerHTML = `<div class="page-head">${S('magnifier', { size: 100, cls: 'stamp' })}<div><div class="eyebrow">Справочник</div><h1>Словарь терминов</h1></div></div>
      <input class="search" id="gq" placeholder="Поиск: ROI, EBITDA, ликвидность…">
      <div class="gloss" id="gl"></div>`;
    const draw = (q) => {
      q = q.toLowerCase();
      document.getElementById('gl').innerHTML = G.filter(x => !q || (x.t + ' ' + x.d).toLowerCase().includes(q))
        .map(x => `<div class="card"><div class="term">${esc(x.t)}</div><div class="def">${esc(x.d)}</div></div>`).join('') || '<p style="color:var(--muted)">Ничего не найдено.</p>';
    };
    document.getElementById('gq').addEventListener('input', e => draw(e.target.value));
    draw('');
  }

  // ---------- tools ----------
  function tools() {
    app.innerHTML = `<div class="page-head">${S('calculator', { size: 100, cls: 'stamp' })}<div><div class="eyebrow">Практика на цифрах</div><h1>Калькуляторы</h1></div></div>
      <p class="lead">Меняй цифры и смотри, как меняется результат. Так формулы из лекций превращаются в интуицию.</p>

      <div class="box tool" id="t-compound"><h3>📈 Сложный процент</h3>
        <div class="fields">
          <label class="f">Начальная сумма, €<input type="number" id="c-p" value="1000"></label>
          <label class="f">Пополнение в месяц, €<input type="number" id="c-m" value="200"></label>
          <label class="f">Доходность в год, %<input type="number" id="c-r" value="8" step="0.1"></label>
          <label class="f">Срок, лет<input type="number" id="c-y" value="20"></label>
        </div>
        <div class="result" id="c-out"></div>
        <canvas class="chart" id="c-chart"></canvas>
        <div class="legend"><span><i style="background:#c08a4a"></i>Вложено</span><span><i style="background:#6aa8ff"></i>Заработано процентами</span></div>
      </div>

      <div class="box tool"><h3>🔥 Runway и Burn Rate</h3>
        <div class="fields">
          <label class="f">Деньги на счёте, €<input type="number" id="r-cash" value="120000"></label>
          <label class="f">Расходы в месяц, €<input type="number" id="r-exp" value="25000"></label>
          <label class="f">Выручка в месяц, €<input type="number" id="r-rev" value="10000"></label>
          <label class="f">Рост выручки в месяц, %<input type="number" id="r-g" value="5" step="0.5"></label>
        </div>
        <div class="result" id="r-out"></div>
      </div>

      <div class="box tool"><h3>🎯 Unit-экономика: LTV / CAC</h3>
        <div class="fields">
          <label class="f">Подписка в месяц (ARPU), €<input type="number" id="u-arpu" value="50"></label>
          <label class="f">Валовая маржа, %<input type="number" id="u-gm" value="80"></label>
          <label class="f">Отток клиентов в месяц (churn), %<input type="number" id="u-churn" value="3" step="0.1"></label>
          <label class="f">CAC — стоимость привлечения, €<input type="number" id="u-cac" value="300"></label>
        </div>
        <div class="result" id="u-out"></div>
      </div>

      <div class="box tool"><h3>⚖️ Кредитное плечо (Leverage)</h3>
        <div class="fields">
          <label class="f">Свои деньги, €<input type="number" id="l-eq" value="50000"></label>
          <label class="f">Заём, €<input type="number" id="l-debt" value="150000"></label>
          <label class="f">Ставка по займу, %<input type="number" id="l-rate" value="6" step="0.1"></label>
          <label class="f">Доходность актива, % (может быть минус)<input type="number" id="l-ret" value="10" step="0.5"></label>
        </div>
        <div class="result" id="l-out"></div>
        <div class="callout warn" style="margin-top:14px">Попробуй поставить доходность актива −10%: плечо умножает не только прибыль, но и убытки.</div>
      </div>

      <div class="box tool"><h3>☁️ Выручка SaaS</h3>
        <div class="fields">
          <label class="f">Подписка в месяц, €<input type="number" id="s-price" value="50"></label>
          <label class="f">Чистая маржа, %<input type="number" id="s-margin" value="20"></label>
          <label class="f">Мультипликатор оценки (x годовой выручки)<input type="number" id="s-mult" value="5" step="0.5"></label>
        </div>
        <div class="bars" id="s-out"></div>
        <p style="color:var(--muted);font-size:.85rem;margin-top:12px">Выручка — не прибыль и не личное состояние владельца. Мультипликатор сильно зависит от роста, маржи и рынка.</p>
      </div>

      <div class="box tool"><h3>⏳ Правило 72</h3>
        <div class="fields"><label class="f">Доходность в год, %<input type="number" id="x-r" value="10" step="0.5"></label></div>
        <div class="result" id="x-out"></div>
      </div>`;

    const v = (id) => parseFloat(document.getElementById(id).value) || 0;
    const stat = (val, lbl, color) => `<div class="stat"><div class="v" ${color ? `style="color:${color}"` : ''}>${val}</div><div class="l">${lbl}</div></div>`;

    function compound() {
      const P = v('c-p'), M = v('c-m'), r = v('c-r') / 100 / 12, Y = Math.max(1, Math.min(60, Math.round(v('c-y'))));
      let bal = P, inv = P; const pts = [{ inv, bal }];
      for (let y = 1; y <= Y; y++) { for (let k = 0; k < 12; k++) { bal = bal * (1 + r) + M; inv += M; } pts.push({ inv, bal }); }
      document.getElementById('c-out').innerHTML = stat(eur(bal), `итого через ${Y} лет`, 'var(--gold-2)') + stat(eur(inv), 'вложено своих') + stat(eur(bal - inv), 'заработано процентами', 'var(--green)') + stat(fmt(bal / Math.max(inv, 1), 1) + 'x', 'рост на каждый вложенный €');
      drawChart(document.getElementById('c-chart'), pts);
    }
    function runway() {
      const cash = v('r-cash'), exp = v('r-exp'), rev0 = v('r-rev'), g = v('r-g') / 100;
      const burn = exp - rev0;
      let c = cash, rev = rev0, m = 0;
      while (c > 0 && m < 120) { c -= (exp - rev); rev *= (1 + g); m++; if (rev >= exp) break; }
      const simple = burn > 0 ? cash / burn : Infinity;
      const breakeven = rev >= exp && c > 0;
      document.getElementById('r-out').innerHTML =
        stat(burn > 0 ? eur(burn) : '€0', 'Net burn в месяц') +
        stat(burn > 0 ? fmt(simple, 1) + ' мес' : '∞', 'Runway без роста') +
        stat(breakeven ? `через ${m} мес` : (m >= 120 ? '> 10 лет' : `не успеешь`), breakeven ? 'выход на безубыточность' : `деньги закончатся на ${m}-м мес`, breakeven ? 'var(--green)' : 'var(--red)');
    }
    function unit() {
      const arpu = v('u-arpu'), gm = v('u-gm') / 100, ch = v('u-churn') / 100, cac = v('u-cac');
      const life = ch > 0 ? 1 / ch : Infinity;
      const ltv = arpu * gm * life;
      const ratio = ltv / (cac || 1);
      const payback = cac / (arpu * gm || 1);
      const col = ratio >= 3 ? 'var(--green)' : ratio >= 1 ? 'var(--gold-2)' : 'var(--red)';
      document.getElementById('u-out').innerHTML =
        stat(isFinite(life) ? fmt(life, 1) + ' мес' : '∞', 'средняя жизнь клиента') +
        stat(isFinite(ltv) ? eur(ltv) : '∞', 'LTV (по валовой прибыли)') +
        stat(isFinite(ratio) ? fmt(ratio, 1) + 'x' : '∞', ratio >= 3 ? 'LTV/CAC — здоровая модель' : ratio >= 1 ? 'LTV/CAC — на грани' : 'LTV/CAC — модель убыточна', col) +
        stat(fmt(payback, 1) + ' мес', 'окупаемость CAC');
    }
    function leverage() {
      const eq = v('l-eq'), debt = v('l-debt'), rate = v('l-rate') / 100, ret = v('l-ret') / 100;
      const asset = eq + debt;
      const profit = asset * ret - debt * rate;
      const roeLev = profit / (eq || 1) * 100;
      const roeNo = ret * 100;
      document.getElementById('l-out').innerHTML =
        stat(eur(asset), `актив (плечо ${fmt(asset / (eq || 1), 1)}x)`) +
        stat(fmt(roeNo, 1) + '%', 'доходность без плеча') +
        stat(fmt(roeLev, 1) + '%', 'доходность на свои деньги с плечом', roeLev >= 0 ? 'var(--green)' : 'var(--red)') +
        stat(eur(profit), 'результат за год', profit >= 0 ? 'var(--green)' : 'var(--red)');
    }
    function saas() {
      const price = v('s-price'), mg = v('s-margin') / 100, mult = v('s-mult');
      const tiers = [1000, 5000, 10000, 50000, 100000];
      const max = tiers[tiers.length - 1] * price * 12 * Math.max(mult, 1);
      document.getElementById('s-out').innerHTML = tiers.map(n => {
        const rev = n * price * 12;
        return `<div class="bar-row"><div class="lbl"><span>${fmt(n)} клиентов</span><span>выручка ${eur(rev)} · прибыль ${eur(rev * mg)} · оценка ≈ ${eur(rev * mult)}</span></div>
          <div class="bar"><span style="width:${rev * mult / max * 100}%;background:linear-gradient(90deg,var(--blue),var(--gold));transition:width .5s"></span></div></div>`;
      }).join('');
    }
    function r72() {
      const r = v('x-r');
      document.getElementById('x-out').innerHTML = stat(r > 0 ? fmt(72 / r, 1) + ' лет' : '∞', 'деньги удвоятся примерно за') + stat(r > 0 ? fmt(Math.log(2) / Math.log(1 + r / 100), 1) + ' лет' : '∞', 'точный расчёт');
    }
    const all = () => { compound(); runway(); unit(); leverage(); saas(); r72(); };
    app.querySelectorAll('input').forEach(i => i.addEventListener('input', () => {
      all();
      i.closest('.tool').querySelectorAll('.stat').forEach(s => { s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); });
    }));
    window.onresize = () => { if (location.hash.includes('tools')) compound(); };
    all();
  }

  function drawChart(cv, pts) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const pad = { l: 64, r: 14, t: 14, b: 28 };
    const max = Math.max(...pts.map(p => p.bal), 1);
    const X = i => pad.l + (w - pad.l - pad.r) * i / (pts.length - 1 || 1);
    const Y = val => h - pad.b - (h - pad.t - pad.b) * val / max;
    cv._pts = pts;
    const css = getComputedStyle(document.documentElement), V = (k) => css.getPropertyValue(k).trim();
    ctx.font = '11px Inter, sans-serif'; ctx.fillStyle = V('--muted'); ctx.strokeStyle = V('--chart-grid'); ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const val = max * g / 4, y = Y(val);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText(val >= 1e6 ? '€' + fmt(val / 1e6, 1) + 'M' : '€' + fmt(val / 1e3) + 'k', 6, y + 4);
    }
    const step = Math.ceil(pts.length / 10);
    pts.forEach((p, i) => { if (i % step === 0 || i === pts.length - 1) ctx.fillText(i, X(i) - 4, h - 8); });
    const area = (key, color) => {
      ctx.beginPath(); ctx.moveTo(X(0), Y(0));
      pts.forEach((p, i) => ctx.lineTo(X(i), Y(p[key])));
      ctx.lineTo(X(pts.length - 1), Y(0)); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    };
    area('bal', V('--chart-int'));
    area('inv', V('--chart-inv'));
  }

  const fs0 = store.get('fs', 0); if (fs0) document.body.classList.add(['', 'fs-l', 'fs-xl'][fs0]);
  route();
})();
