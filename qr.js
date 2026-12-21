// The public format deliberately contains no free text or private survey answers.
const ecologyQR = (() => {
  const version = 1;
  const length = 36;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const formatId = hex => hex.replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
  const encode = data => {
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    bytes[0] = version;
    data.sessionId.replaceAll('-', '').match(/../g).forEach((pair, i) => { bytes[i + 1] = parseInt(pair, 16); });
    view.setUint32(17, Math.floor(Date.parse(data.startedAt) / 60000));
    view.setInt16(21, data.offset);
    view.setUint32(23, data.diet.reduce((sum, count, i) => sum + (count + 1) * 5 ** i, 0));
    const { mode, executionMode, auth, receipt, stage, completed, analysis } = data.management;
    bytes[27] = (mode + 1) | ((executionMode + 1) << 2) | (auth << 4) | (receipt << 5);
    bytes[28] = stage | (completed << 3) | (analysis << 4);
    data.management.recent.slice(-12).forEach((event, i) => {
      bytes[29 + (i >> 1)] |= event << (i % 2 * 4);
    });
    bytes[35] = bytes.slice(0,35).reduce((sum, value) => (sum * 31 + value) & 255, 0);
    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
  };

  function decode(token) {
    if (token.length !== length * 4 / 3 || [...token].some(char => !alphabet.includes(char))) throw Error('编码长度或字符有误');
    const bytes = Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
    if (bytes[0] !== version) throw Error('档案版本不兼容');
    if (bytes[35] !== bytes.slice(0,35).reduce((sum, value) => (sum * 31 + value) & 255, 0)) throw Error('档案数据损坏');
    const view = new DataView(bytes.buffer);
    const minute = view.getUint32(17);
    const offset = view.getInt16(21);
    const dietCode = view.getUint32(23);
    const receipt = bytes[27] >> 5;
    const analysis = bytes[28] >> 4;
    const mode = (bytes[27] & 3) - 1;
    const executionMode = ((bytes[27] >> 2) & 3) - 1;
    const recent = Array.from(bytes.slice(29,35)).flatMap(n => [n & 15, n >> 4]).filter(Boolean);
    if ((bytes[7] >> 4) !== 4 || (bytes[9] >> 6) !== 2 ||
        minute < 0 || minute > 68374080 || Math.abs(offset) > 840 || dietCode >= 5 ** 13 ||
        analysis > 4 || receipt > 3 || executionMode === 2 || !!receipt !== (executionMode >= 0)) throw Error('档案字段超出范围');
    const sessionId = formatId(Array.from(bytes.slice(1,17), n => n.toString(16).padStart(2,'0')).join(''));
    return {
      sessionId, startedAt: new Date(minute * 60000).toISOString(), offset,
      diet: Array.from({length:13}, (_, i) => Math.floor(dietCode / 5 ** i) % 5 - 1),
      management: { mode, executionMode, auth: !!(bytes[27] & 16), receipt,
        stage: bytes[28] & 7, completed: !!(bytes[28] & 8), analysis, recent }
    };
  }

  function url(token) {
    const base = new URL("https://sixwater66.github.io/Biobalance/");
    base.hash = 'archive/' + token;
    return base.href;
  }

  function graphic(link) {
    const code = qrcode(0, 'L');
    code.addData(link, 'Byte');
    code.make();
    const size = code.getModuleCount();
    const dark = [];
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (code.isDark(row,col)) dark.push('M' + (col + 4) + ' ' + (row + 4) + 'h1v1h-1z');
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="archive-qr" role="img" aria-label="独立纪念档案二维码" viewBox="0 0 ' + (size + 8) + ' ' + (size + 8) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="' + dark.join('') + '"/></svg>';
  }
  return { encode, decode, url, graphic };
})();
