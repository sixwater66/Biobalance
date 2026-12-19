const ecologyFingerprint = (() => {
  const colors = ['#854e61','#7a9656','#daaf50','#ca7969','#a4a849','#b77a55','#8cacc1','#b49158','#79a667','#977350','#ab7583','#a9a369','#bc8850'];
  function seed(text) {
    let value = 2166136261;
    for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619);
    return value >>> 0;
  }
  function render(data, mono = false, compact = false) {
    let value = seed(ecologyQR.encode(data) + (data.privateMark ?? ''));
    const next = () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
    const m = data.management;
    const ink = mono ? '#000' : '#3d624f';
    const paper = mono ? '#fff' : '#edf1df';
    const pieces = [];
    if (compact) {
      for (let i = 0; i < 10; i++) {
        const angle = 2 * Math.PI * i / 10;
        const radius = 21 + next() * 14;
        pieces.push('<circle cx="' + (50 + Math.cos(angle) * radius).toFixed(1) + '" cy="' +
          (50 + Math.sin(angle) * radius).toFixed(1) + '" r="' + (2 + next() * 4).toFixed(1) + '" fill="' + ink + '"/>');
      }
    } else {
      data.diet.forEach((count, category) => {
        for (let i = 0; i < count; i++) {
          const angle = category / data.diet.length * 6.28 + i * .16;
          const r = 24 + 12 * next();
          const x = (50 + Math.cos(angle) * r).toFixed(1);
          const y = (50 + Math.sin(angle) * r).toFixed(1);
          const color = mono ? ink : colors[category];
          pieces.push('<rect x="-3" y="-2" width="6" height="4" rx="' + (category % 3) +
            '" transform="translate(' + x + ' ' + y + ') rotate(' + (category * 39 + i * 21) + ')" fill="' + color + '"/>');
        }
      });
      for (let i = 0; i < 4; i++) {
        const x = 29 + next() * 42;
        const y = i % 2 ? 67 + next() * 6 : 27 + next() * 6;
        pieces.push('<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) +
          'q3 -5 7 -2t-1 5t-6 -3Z" fill="none" stroke="' + ink + '" stroke-width="1.4"/>');
      }
      const signal = m.auth ? (mono ? ink : '#bc813b') : ink;
      if (m.mode >= 0) pieces.push('<path d="' + ['M20 50h60','M18 56Q50 14 82 56','M22 48Q40 14 78 52Q60 85 22 48'][m.mode] +
        '" fill="none" stroke="' + signal + '" stroke-width="1.5" stroke-dasharray="' + (m.auth ? 'none' : '2 4') + '"/>');
      pieces.push('<rect x="17" y="47" width="12" height="6" rx="3" fill="' + (m.auth ? signal : paper) + '" stroke="' + ink + '"/>');
      pieces.push('<path d="M39 46q10 -12 21 -4q11 8 3 15q-10 11 -22 2q-7 -6 -2 -13Z" fill="' +
        (m.receipt === 2 ? ink : paper) + '" stroke="' + ink + '" stroke-width="2.3"/>');
      if (m.receipt) pieces.push('<circle cx="53" cy="50" r="3" fill="' + (m.receipt === 2 ? paper : signal) + '"/>');
      if (data.antibiotic) pieces.push('<path d="M68 77l7 -7" stroke="' + (mono ? ink : '#6689ac') + '" stroke-width="4" stroke-linecap="round"/>');
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="archive-fingerprint" role="img" aria-label="生成式生态指纹" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="' +
      paper + '" stroke="' + ink + '" stroke-width="' + (compact ? 3 : 1) + '"/>' + pieces.join('') + '</svg>';
  }
  return { render };
})();
