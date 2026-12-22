const ecologyFingerprint = (() => {
  const colors = ['#854e61','#7a9656','#daaf50','#ca7969','#a4a849','#b77a55','#8cacc1','#b49158','#79a667','#977350','#ab7583','#a9a369','#bc8850'];
  function seed(text) {
    let value = 2166136261;
    for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619);
    return value >>> 0;
  }
  function render(data) {
    let value = seed(ecologyQR.encode(data) + (data.privateMark ?? '') + (data.negotiationMark ?? ''));
    const next = () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
    const m = data.management;
    const ink = '#3d624f';
    const paper = '#edf1df';
    const pieces = [];
    data.diet.forEach((count, category) => {
      for (let i = 0; i < count; i++) {
        const angle = category / data.diet.length * 6.28 + i * .16;
        const r = 24 + 12 * next();
        const x = (50 + Math.cos(angle) * r).toFixed(1);
        const y = (50 + Math.sin(angle) * r).toFixed(1);
        const color = colors[category];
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
    const signal = m.auth ? '#bc813b' : ink;
    if (m.mode >= 0) pieces.push('<path d="' + ['M20 50h60','M18 56Q50 14 82 56','M22 48Q40 14 78 52Q60 85 22 48'][m.mode] +
      '" fill="none" stroke="' + signal + '" stroke-width="1.5" stroke-dasharray="' + (m.auth ? 'none' : '2 4') + '"/>');
    pieces.push('<rect x="17" y="47" width="12" height="6" rx="3" fill="' + (m.auth ? signal : paper) + '" stroke="' + ink + '"/>');
    pieces.push('<path d="M39 46q10 -12 21 -4q11 8 3 15q-10 11 -22 2q-7 -6 -2 -13Z" fill="' +
      (m.receipt === 2 ? ink : paper) + '" stroke="' + ink + '" stroke-width="2.3"/>');
    if (m.receipt) pieces.push('<circle cx="53" cy="50" r="3" fill="' + (m.receipt === 2 ? paper : signal) + '"/>');
    if (data.antibiotic) pieces.push('<path d="M68 77l7 -7" stroke="#6689ac" stroke-width="4" stroke-linecap="round"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" class="archive-fingerprint" role="img" aria-label="生成式生态指纹" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="' +
      paper + '" stroke="' + ink + '" stroke-width="1"/>' + pieces.join('') + '</svg>';
  }
  function specimen(data, mono = false) {
    let value = seed(ecologyQR.encode(data));
    const next = () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
    const m = data.management;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" class="archive-fingerprint" role="img" aria-label="生成式生态指纹" viewBox="0 0 100 100">';
    if (mono) {
      const cells = Array.from({length: 24}, (_,i) => {
        const angle = i * 2.4, r = 7 * Math.sqrt(i);
        const x = 50 + Math.cos(angle)*r, y = 50 + Math.sin(angle)*r;
        return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${3 + next()*2}" ry="${2.4 + next()*1.2}" transform="rotate(${Math.round(next()*180)} ${x.toFixed(2)} ${y.toFixed(2)})" />`;
      }).join('');
      return svg + '<path d="M7 21v-9q0-5 5-5h9m58 0h9q5 0 5 5v9m0 58v9q0 5-5 5h-9m-58 0h-9q-5 0-5-5v-9" fill="none" stroke="#000" stroke-width="2.3"/><circle cx="50" cy="50" r="39" fill="none" stroke="#000" stroke-width="1.3" stroke-dasharray="17 2 4 2"/><g fill="#000">' + cells + '</g></svg>';
    }
    const discId = 'specimen-gel-' + data.sessionId.slice(0,8);
    const gelColors = ['#93605d','#88bd65','#e6b648','#dc9970','#8cbc71','#bc8a59','#abc4cf','#d8ba6a','#9ec66e','#af8872','#c595ae','#7eae81','#ebc256'];
    const cells = data.diet.flatMap((count,i) => Array.from({length:Math.max(0,count)}, (_,j) => {
      const angle = i * .48 + j * .13 + next()*.16;
      const r = 29 + next()*12;
      const x = 50 + r*Math.cos(angle), y = 50 + r*Math.sin(angle);
      const size = 1.6 + next()*1.8;
      return `<circle cx="${x}" cy="${y}" r="${size}" fill="${gelColors[i]}" stroke="#fff" stroke-opacity=".65" stroke-width=".55"/>`;
    })).join('');
    const habitat = Array.from({length: 9}, (_,i) => {
      const angle = i * .698 + next()*.24;
      const x = 50 + 32*Math.cos(angle), y = 50 + 32*Math.sin(angle);
      const rotation = Math.round(angle*57);
      const color = ['#7db964','#72c8ad','#b1c770','#a3badd'][i % 4];
      return `<g transform="translate(${x} ${y}) rotate(${rotation})"><path d="M-6 0C-8-6-2-7 2-5C8-7 8 3 5 5C1 8-5 6-6 0Z" fill="${color}" stroke="#fff" stroke-opacity=".72" stroke-width=".75"/><ellipse cx="-2" cy="-2" rx="2.8" ry="1.4" fill="#fff" opacity=".43"/></g>`;
    }).join('');
    const trail = m.mode < 0 ? '' : `<path d="${['M22 64Q48 34 77 29','M20 69Q29 24 79 34','M23 67Q53 21 77 49Q65 72 37 75'][m.mode]}" fill="none" stroke="${m.auth ? '#f6c56b' : '#91ad87'}" stroke-width="1.4" stroke-dasharray="${m.auth ? 'none' : '2 3'}"/>`;
    return svg + `<defs><radialGradient id="${discId}" cx=".39" cy=".34"><stop stop-color="#fcfff6"/><stop offset=".78" stop-color="#e0efce"/><stop offset="1" stop-color="#a6c38f"/></radialGradient></defs>
      <circle cx="50" cy="50" r="48" fill="#e3ecd5"/>
      <circle cx="50" cy="50" r="44" fill="url(#${discId})" stroke="#f6fae9" stroke-width="2"/>
      <path d="M17 38A36 36 0 0 1 56 15" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      ${habitat}${cells}${trail}
      <g transform="translate(68 30) rotate(-35)" opacity="${m.receipt ? 1 : .58}"><path d="M-9-3v-3m5 2v-3m5 2v-3m5 4v-3M-8 3v3m5-2v3m5-3v3m5-4v3" stroke="#7873af" stroke-width=".85"/><rect x="-12" y="-4.7" width="24" height="9.4" rx="4.7" fill="${m.receipt === 2 ? '#7771bd' : '#aaa3d8'}" stroke="#fff" stroke-width=".65"/><path d="M-8-1h14" stroke="#fff" stroke-opacity=".62" stroke-linecap="round"/></g>
      <g transform="translate(48 53) rotate(-44)"><rect x="-16" y="-7" width="32" height="14" rx="7" fill="${m.auth ? '#e9bc78' : '#d6d9b1'}" stroke="#fff" stroke-width="1.5"/><path d="M0-6h9a6 6 0 0 1 0 12H0Z" fill="${m.auth ? '#b3a9e7' : '#aab7bb'}"/><path d="M-10-3h19" stroke="#fff" stroke-opacity=".8" stroke-width="1.4" stroke-linecap="round"/></g></svg>`;
  }
  return { render, specimen };
})();
