// ═══ Ру таңбалары (SVG) ═══
// Пішіндер дәстүрлі таңба атауларына сүйеніп салынған (Википедия: «Казахские рода»).
// Бір рудың бірнеше нұсқасы болуы мүмкін — админде өзгертуге болады.
(function () {
  const S = (d) => `<path d="${d}"/>`;
  const TAMGA = {
    koz:       { name: 'Көз',        svg: '<circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="9" class="f"/>' },
    dongelek:  { name: 'Дөңгелек',   svg: '<circle cx="50" cy="50" r="32"/>' },
    bosaga:    { name: 'Босаға',     svg: S('M28 86V20H72V86') },
    qosalip:   { name: 'Қос әліп',   svg: S('M36 16V84M64 16V84') },
    alip:      { name: 'Әліп',       svg: S('M50 14V86') },
    shomish:   { name: 'Шөміш',      svg: S('M50 12V52') + '<circle cx="50" cy="69" r="16"/>' },
    tarak:     { name: 'Тарақ',      svg: S('M16 28H84M24 28V78M41 28V78M59 28V78M76 28V78') },
    sadak:     { name: 'Садақ-оқ',   svg: S('M34 14Q86 50 34 86M14 50H86M72 38L86 50L72 62') },
    ai:        { name: 'Ай',         svg: '<path class="f" d="M64 14A37 37 0 1 0 64 86A29 29 0 1 1 64 14Z"/>' },
    tumar:     { name: 'Тұмар',      svg: S('M50 16L84 80H16Z') },
    koseu:     { name: 'Көсеу',      svg: S('M28 86L60 22L80 30') },
    shylbyr:   { name: 'Шылбыр',     svg: S('M12 50C25 22 38 22 50 50S75 78 88 50') },
    abak:      { name: 'Абақ',       svg: '<circle cx="50" cy="50" r="22"/>' + S('M50 12V88') },
    muiz:      { name: 'Мүйіз',      svg: S('M32 86C32 42 54 16 80 24C70 34 56 46 60 72') },
    balta:     { name: 'Балта',      svg: S('M44 88V14M44 22Q82 18 78 46Q60 40 44 46') },
    bagana:    { name: 'Бағана',     svg: S('M20 20H80M50 20V88') },
    bakan:     { name: 'Бақан',      svg: S('M50 88V50L24 14M50 50L76 14') },
    ashamai:   { name: 'Ашамай',     svg: S('M20 82L50 22L80 82M32 62H68') },
    tuiemoiyn: { name: 'Түйе мойын', svg: S('M30 88V42Q30 14 56 14Q76 14 76 36') },
    tostagan:  { name: 'Тостаған',   svg: S('M14 38H86M20 38Q50 96 80 38') },
    sirga:     { name: 'Сырға',      svg: '<circle cx="50" cy="34" r="18"/>' + S('M50 52V76') + '<circle cx="50" cy="82" r="6" class="f"/>' },
    kuray:     { name: 'Құрай',      svg: S('M50 12V88M50 36L28 20M50 56L72 40') },
    arqar:     { name: 'Арқар',      svg: S('M50 88V56C50 30 24 24 20 44C17 60 38 62 38 48M50 56C50 30 76 24 80 44C83 60 62 62 62 48') },
    oyu:       { name: 'Ою (белгісіз)', svg: S('M50 88V58C50 34 32 26 24 40C18 52 34 58 37 48M50 58C50 34 68 26 76 40C82 52 66 58 63 48M50 30V14') },
  };
  function tamgaSvg(key, opts = {}) {
    const t = TAMGA[key] || TAMGA.oyu;
    const sw = opts.stroke || 9;
    return `<svg viewBox="0 0 100 100" class="tamga-svg" aria-label="${t.name}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><style>.f{fill:currentColor;stroke:none}</style>${t.svg}</svg>`;
  }
  // Сыйлық эмодзиі (сурет жоқ кезде)
  const GIFT_EMOJI = { 'rose': '🌹', 'tiktok': '🎵', 'gg': '🎮', 'wink': '😉', 'ice cream cone': '🍦', 'finger heart': '🫰',
    'doughnut': '🍩', 'hand hearts': '🤲', 'corgi': '🐕', 'lion': '🦁', 'perfume': '🧴', 'rosa': '🌷', 'confetti': '🎊', 'money gun': '💸', 'galaxy': '🌌', 'universe': '🪐' };
  const giftEmoji = (name) => GIFT_EMOJI[String(name || '').toLowerCase()] || '🎁';
  window.TAMGA = TAMGA; window.tamgaSvg = tamgaSvg; window.giftEmoji = giftEmoji;
})();
