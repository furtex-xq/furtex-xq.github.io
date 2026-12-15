/* Карандашные стикеры: SVG + фильтры «дрожащая линия» и «зерно графита» */
(function () {
  const C = { gold: '#e3a72f', green: '#3fae74', blue: '#4b8fe0', red: '#e2645a', purple: '#8b6fd6', teal: '#2fb3b0', pink: '#e477a8', brown: '#b07a4a' };

  // общие defs: фильтры и штриховки
  const defs = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="pc1" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="2" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="7" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.7 -0.25" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <filter id="pc2" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="3.2" xChannelSelector="G" yChannelSelector="R" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="4" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.5 -0.3" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.96  0 0 0 0 0.93  0 0 0 0 0.86  0 0 0 0.35 0" result="t"/>
      <feComposite in="t" in2="SourceGraphic" operator="in" result="tt"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="tt"/></feMerge></filter>
    ${Object.entries(C).map(([k, v]) => `
    <pattern id="h-${k}" patternUnits="userSpaceOnUse" width="4.2" height="4.2" patternTransform="rotate(38)">
      <line x1="0" y1="0" x2="0" y2="4.2" stroke="${v}" stroke-width="2.3" opacity=".85"/>
    </pattern>`).join('')}
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', defs);

  // fill(путь, цвет) — тонировка + штриховка
  const F = (shape, c) => shape.replace('/>', ` fill="${C[c]}" fill-opacity=".22"/>`) + shape.replace('/>', ` fill="url(#h-${c})"/>`);

  // каждая иллюстрация: fills (цвет) + ink (контуры), система координат 0..100
  const ART = {
    piggy: {
      fills: F('<ellipse cx="48" cy="58" rx="32" ry="24"/>', 'pink') + F('<circle cx="70" cy="20" r="9"/>', 'gold'),
      ink: `<ellipse cx="48" cy="58" rx="32" ry="24"/><path d="M78 52 q10 -2 10 8 q0 8 -10 6"/><circle cx="83" cy="58" r="1.2"/>
        <path d="M30 38 l-4 -12 l12 8"/><circle cx="62" cy="50" r="2"/><path d="M40 40 h14"/>
        <path d="M28 78 v10 h7 v-8 M58 80 v9 h7 v-10"/><path d="M16 56 q-8 -2 -6 -9 q2 -4 6 -1"/>
        <circle cx="70" cy="20" r="9"/><path d="M70 15 v10 M67 17 h5 M67 23 h5"/><path d="M50 30 v4 M55 31 l-2 4 M45 31 l2 4" stroke-width="1.4"/>`
    },
    calculator: {
      fills: F('<rect x="26" y="12" width="48" height="76" rx="7"/>', 'blue') + F('<rect x="33" y="20" width="34" height="16" rx="3"/>', 'green'),
      ink: `<rect x="26" y="12" width="48" height="76" rx="7"/><rect x="33" y="20" width="34" height="16" rx="3"/>
        <path d="M52 28 h10 M57 24 v8" stroke-width="1.6"/>
        ${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${34 + c * 12}" y="${44 + r * 13}" width="8" height="8" rx="2"/>`).join('')).join('')}`
    },
    coins: {
      fills: F('<path d="M14 80 v-10 h22 v10 z"/>', 'gold') + F('<path d="M40 80 v-24 h22 v24 z"/>', 'gold') + F('<path d="M66 80 v-42 h22 v42 z"/>', 'gold'),
      ink: `${[0, 1].map(i => `<ellipse cx="25" cy="${80 - i * 6}" rx="11" ry="3.5"/>`).join('')}
        ${[0, 1, 2, 3, 4].map(i => `<ellipse cx="51" cy="${80 - i * 6}" rx="11" ry="3.5"/>`).join('')}
        ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<ellipse cx="77" cy="${80 - i * 6}" rx="11" ry="3.5"/>`).join('')}
        <path d="M12 52 q22 -6 38 -22 q8 -8 18 -18"/><path d="M58 10 l11 1 l-2 11"/>`
    },
    drop: {
      fills: F('<path d="M50 10 C36 34 22 48 22 64 a28 28 0 0 0 56 0 C78 48 64 34 50 10 Z"/>', 'teal'),
      ink: `<path d="M50 10 C36 34 22 48 22 64 a28 28 0 0 0 56 0 C78 48 64 34 50 10 Z"/>
        <path d="M58 56 a10 10 0 1 0 0 16 M38 61 h16 M38 67 h16" stroke-width="2.6"/><path d="M32 56 q2 -8 8 -14" stroke-width="1.4"/>`
    },
    chart: {
      fills: F('<path d="M16 84 L16 66 L36 56 L52 62 L70 38 L86 26 L86 84 Z"/>', 'green'),
      ink: `<path d="M12 10 v76 h80"/><path d="M16 66 L36 56 L52 62 L70 38 L86 24"/><path d="M76 22 l11 1 l-2 11"/>
        <path d="M30 86 v4 M50 86 v4 M70 86 v4" stroke-width="1.4"/>`
    },
    bank: {
      fills: F('<path d="M12 36 L50 12 L88 36 Z"/>', 'gold') + F('<rect x="14" y="78" width="72" height="10"/>', 'brown'),
      ink: `<path d="M12 36 L50 12 L88 36 Z"/><path d="M14 40 h72"/><rect x="14" y="78" width="72" height="10"/>
        ${[22, 40, 58, 74].map(x => `<path d="M${x} 44 v32 M${x + 6} 44 v32"/>`).join('')}<circle cx="50" cy="28" r="3.5"/>`
    },
    scales: {
      fills: F('<path d="M10 56 q12 14 24 0 z"/>', 'purple') + F('<path d="M66 50 q12 14 24 0 z"/>', 'purple') + F('<path d="M36 90 h28 l-6 -8 h-16 z"/>', 'brown'),
      ink: `<path d="M50 14 v70"/><circle cx="50" cy="12" r="3"/><path d="M20 30 L80 24"/>
        <path d="M22 30 L10 56 M22 30 L34 56 M78 24 L66 50 M78 24 L90 50"/><path d="M10 56 q12 14 24 0 z M66 50 q12 14 24 0 z"/><path d="M36 90 h28 l-6 -8 h-16 z"/>`
    },
    lever: {
      fills: F('<path d="M44 82 L54 64 L64 82 Z"/>', 'red') + F('<rect x="12" y="38" width="20" height="18" rx="2"/>', 'blue'),
      ink: `<path d="M8 58 L92 70"/><path d="M44 82 L54 64 L64 82 Z"/><rect x="12" y="38" width="20" height="18" rx="2" transform="rotate(8 22 47)"/>
        <path d="M84 40 v22 M78 54 l6 8 l6 -8"/><path d="M14 84 h76" stroke-width="1.4"/><path d="M18 44 h8" stroke-width="1.4"/>`
    },
    pie: {
      fills: F('<path d="M48 54 L48 18 A36 36 0 0 1 82 62 Z"/>', 'gold') + F('<path d="M48 54 L82 62 A36 36 0 1 1 48 18 Z"/>', 'blue'),
      ink: `<circle cx="48" cy="54" r="36"/><path d="M48 54 L48 18 M48 54 L82 62"/><path d="M58 32 l6 6 M66 26 l4 10" stroke-width="1.4"/>`
    },
    rocket: {
      fills: F('<path d="M50 8 C66 22 70 44 66 66 H34 C30 44 34 22 50 8 Z"/>', 'red') + F('<path d="M40 70 Q50 98 60 70 Z"/>', 'gold') + F('<circle cx="50" cy="38" r="7"/>', 'blue'),
      ink: `<path d="M50 8 C66 22 70 44 66 66 H34 C30 44 34 22 50 8 Z"/><circle cx="50" cy="38" r="7"/>
        <path d="M34 50 L20 68 L34 66 M66 50 L80 68 L66 66"/><path d="M40 70 Q50 98 60 70"/><path d="M44 72 q6 12 12 0" stroke-width="1.4"/>
        <path d="M14 22 l3 0 M15.5 20.5 v3 M84 30 l3 0 M85.5 28.5 v3" stroke-width="1.4"/>`
    },
    books: {
      fills: F('<rect x="14" y="70" width="70" height="14" rx="2"/>', 'red') + F('<rect x="20" y="54" width="62" height="14" rx="2"/>', 'blue') + F('<rect x="16" y="38" width="66" height="14" rx="2"/>', 'green') + F('<path d="M60 36 L72 8 L84 13 L72 40 Z"/>', 'gold'),
      ink: `<rect x="14" y="70" width="70" height="14" rx="2"/><rect x="20" y="54" width="62" height="14" rx="2"/><rect x="16" y="38" width="66" height="14" rx="2"/>
        <path d="M24 70 v14 M74 54 v14 M26 38 v14"/><path d="M60 36 L72 8 L84 13 L72 40 Z"/>`
    },
    map: {
      fills: F('<path d="M10 22 L36 14 L64 22 L90 14 V78 L64 86 L36 78 L10 86 Z"/>', 'gold'),
      ink: `<path d="M10 22 L36 14 L64 22 L90 14 V78 L64 86 L36 78 L10 86 Z"/><path d="M36 14 V78 M64 22 V86" stroke-width="1.4"/>
        <path d="M18 70 q14 -6 20 -16 t22 -10 t18 -16" stroke-dasharray="3 4"/><path d="M72 22 l8 8 M80 22 l-8 8" stroke-width="2.8"/><circle cx="18" cy="70" r="2.5"/>`
    },
    magnifier: {
      fills: F('<circle cx="42" cy="42" r="24"/>', 'teal'),
      ink: `<circle cx="42" cy="42" r="24"/><path d="M60 60 L86 86" stroke-width="5"/><path d="M30 34 q4 -8 12 -9" stroke-width="1.4"/>`
    },
    trophy: {
      fills: F('<path d="M30 14 h40 v18 a20 20 0 0 1 -40 0 Z"/>', 'gold') + F('<rect x="34" y="72" width="32" height="12" rx="2"/>', 'brown'),
      ink: `<path d="M30 14 h40 v18 a20 20 0 0 1 -40 0 Z"/><path d="M30 20 h-10 q0 18 12 20 M70 20 h10 q0 18 -12 20"/>
        <path d="M50 52 v20"/><rect x="34" y="72" width="32" height="12" rx="2"/><path d="M50 22 l3 6 l6 1 l-4.5 4 l1 6 l-5.5 -3 l-5.5 3 l1 -6 l-4.5 -4 l6 -1 z" stroke-width="1.4"/>`
    },
    bulb: {
      fills: F('<path d="M50 10 a24 24 0 0 1 14 44 v10 h-28 v-10 a24 24 0 0 1 14 -44 z"/>', 'gold'),
      ink: `<path d="M50 10 a24 24 0 0 1 14 44 v10 h-28 v-10 a24 24 0 0 1 14 -44 z"/><path d="M38 70 h24 M40 76 h20 M44 82 h12"/>
        <path d="M44 50 q6 -10 12 0" stroke-width="1.4"/><path d="M14 30 l6 3 M86 30 l-6 3 M50 2 v4" stroke-width="1.6"/>`
    }
  };

  // какой стикер у какого модуля/страницы
  const MAP = { literacy: 'calculator', compound: 'coins', cashflow: 'drop', investing: 'chart', corporate: 'bank', tax: 'scales', tools: 'lever', metrics: 'pie', strategy: 'rocket', books: 'books' };

  function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

  window.sticker = function (name, opts = {}) {
    const key = MAP[name] || name;
    const a = ART[key] || ART.bulb;
    const rot = opts.rot != null ? opts.rot : (hash(name) % 15) - 7;
    const size = opts.size || 88;
    return `<span class="sticker ${opts.cls || ''}" style="--rot:${rot}deg;width:${size}px;height:${size}px" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <path class="st-bg" filter="url(#paper)" d="M60 4 C92 4 116 26 116 58 C116 92 92 116 58 116 C26 116 4 92 4 60 C4 28 28 4 60 4 Z"/>
        <g transform="translate(10 10)">
          <g filter="url(#pc1)" stroke="none">${a.fills}</g>
          <g fill="none" stroke="#3b3a40" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#pc1)">${a.ink}</g>
          <g fill="none" stroke="#3b3a40" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" filter="url(#pc2)" opacity=".55" transform="translate(.8 .6)">${a.ink}</g>
        </g>
      </svg></span>`;
  };
})();
