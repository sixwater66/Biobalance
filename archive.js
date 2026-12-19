const exhibitionArchive = (() => {
  const { foods, capsule, stages } = ecologyData;
  const stageKeys = Object.keys(bioBalanceBlueprint.stages);
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
  const codes = [
    '', 'enter', 'request', 'valid', 'range', 'lower', 'keep', 'confirm', 'complete',
    'pause', 'revoke', 'review', 'resume', 'stable', 'decline', 'risk'
  ];
  const eventLabels = [
    '', '授权模拟监测', '提出模式请求', '模拟分析符合预设范围', '请求超出预设范围', '降低目标，重新分析',
    '维持原方案', '接受条件并二次确认执行', '本轮模拟执行完成', '暂停模拟调节', '撤回必要授权',
    '申请模拟专业复核', '重新授权并恢复监测', '记录模拟反馈稳定', '取消本轮执行确认', '生态负担偏高'
  ];
  const modeName = index => levels[index]?.[0] ?? '尚未选择';
  const analysisText = ['尚未取得分析结果','三项条件的模拟样本符合预设范围','超出本轮预设范围','模拟监测数据不足','模拟生态负担偏高'];
  const dimensions = { card: [85.6,54], label: [30,40], a5: [148,210] };
  const templateNames = { card: '彩色身份卡', label: '热敏标签', a5: 'A5 完整档案' };
  const button = (action, label, extra = '') => '<button type="button" data-archive="' + action + '" ' + extra + '>' + label + '</button>';
  const profileLink = '<a class="button secondary" href="#portrait">返回生态画像</a>';
  const scientific = '档案基于自述问答和 2037 情境模拟。生态指纹是生成式视觉标识。真实菌群组成、胆汁酸变化和健康状况均需专业检测。';

  function snapshot(state) {
    const session = exhibitionSession.current;
    const decisions = state.events.flatMap(event => event.decision ? [event.decision] : []);
    const selected = decisions.find(decision => Number.isInteger(decision.mode));
    const analysis = decisions.find(decision => ['valid','range','missing','risk'].includes(decision.action))?.action;
    return {
      sessionId: session.sessionId, startedAt: session.startedAt, offset: session.offset,
      diet: session.ecologyProfile.diet,
      management: {
        mode: selected?.mode ?? -1, executionMode: state.receipt?.level ?? -1,
        auth: !!(state.access.metrics && state.access.ecosystem),
        receipt: state.receipt ? state.receipt.status === '模拟执行完成' ? 2 :
          state.receipt.status === '已接收，模拟执行中' ? 1 : 3 : 0,
        stage: stageKeys.indexOf(state.stage),
        completed: decisions.some(decision => decision.action === 'complete'),
        analysis: [null,'valid','range','missing','risk'].indexOf(analysis ?? null),
        recent: decisions.map(decision => codes.indexOf(decision.action)).filter(index => index > 0).reverse().slice(-12)
      }
    };
  }

  function describe(data) {
    const m = data.management;
    return {
      mode: modeName(m.mode),
      goal: m.mode < 0 ? '尚未提出' : m.mode === 0 ? '延续基础观察' : '请求' + modeName(m.mode),
      capsule: m.receipt === 1 ? '模拟信号已触发' : m.receipt === 2 ? '本轮已执行（模拟）' :
        m.receipt === 3 ? '已暂停 · 停止新增信号' : m.auth ? '监测已授权 · 待执行确认' : '未授权',
      response: ['待触发','已触发 · 等待模拟响应','已记录模拟响应','本轮已暂停'][m.receipt],
      feedback: m.receipt === 2 ? '模拟任务完成，已进入三类反馈观察。' :
        m.receipt === 3 ? '停止新增模拟指令。' : '等待本轮模拟结果。',
      participated: m.stage !== 0 || m.recent.length > 0 || m.mode >= 0
    };
  }

  const foodRows = data => foods.map((food, i) => ({ food, count: data.diet[i] }));
  const pieces = data => foodRows(data).flatMap(({food,count}) => Array.from({length:Math.max(0,count)}, () => food));
  const identity = data => exhibitionSession.identity(data.sessionId, new Date(data.startedAt), data.offset);
  const brand = title => '<div class="archive-brand"><b>BioBalance</b><small>Personal Ecology Specimen</small><strong>' + title + '</strong></div>';
  const pair = (a,b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>';

  function flow(data, compact = false) {
    const m = data.management;
    return '<ol class="archive-flow' + (compact ? ' compact-flow' : '') + '">' +
      [['提出需求', m.mode >= 0],['AI 分析',m.analysis > 0],['选择模式',m.mode >= 0],['光电胶囊',m.receipt > 0],
        ['工程菌响应',m.receipt === 2],['生态反馈',m.completed]].map(([name,done]) =>
        '<li class="' + (done ? 'done' : '') + '"><span>' + (done ? '✓' : '○') + '</span> ' + name + '</li>').join('') + '</ol>';
  }

  function relations(data, state) {
    const m = data.management;
    const status = describe(data);
    const full = state?.events.filter(event => event.decision) ?? [];
    const recent = m.recent.map(index => eventLabels[index]);
    return '<section class="archive-panel"><h2>我的微生态协同记录</h2>' +
      (status.participated ? flow(data) : '<p>尚未参与协同管理。</p>') +
      '<dl class="archive-facts">' + pair('我的调节目标',status.goal) + pair('我选择的代谢模式',status.mode) +
      pair('AI 分析与建议',analysisText[m.analysis]) + pair('光电胶囊', (m.auth ? '当前监测已授权 · ' : '') + status.capsule) +
      pair('工程菌响应',status.response) + pair('最终模拟反馈',status.feedback) + '</dl>' +
      '<div class="archive-roles"><p><b>光电胶囊</b> 在情境中读取模拟环境样本并回传数据。二次确认后才记录模拟光信号。</p>' +
      '<p><b>工程菌</b> 示意信号感知和功能表达。完成模拟任务后才记录响应。</p>' +
      '<p><b>原有菌群</b> 与工程菌共同参与情境中的代谢过程。生态反馈以模拟观察呈现。</p></div>' +
      (full.length ? '<details open><summary>完整协商时间线</summary><ol class="archive-timeline">' +
        full.slice().reverse().map(({decision,time}) => '<li><time>' + escape(time) + '</time><b>' + escape(decision.event) +
          '</b><small>' + escape(decision.actor + ' · ' + decision.reason) + '</small></li>').join('') + '</ol></details>' :
        recent.length ? '<h3>公开协商摘要</h3><ol class="archive-timeline">' + recent.map(event => '<li>' + event + '</li>').join('') + '</ol>' : '') + '</section>';
  }

  function foodList(data, interactive = false) {
    const rows = foodRows(data);
    const eaten = rows.filter(item => item.count > 0);
    return '<div class="archive-food-list">' + eaten.map(({food,count}) => {
      const content = ecologyArt(food.id) + '<span>' + food.name + ' × ' + count + '</span>';
      return interactive ? button('food', content, 'data-food="' + food.id + '"') : '<div>' + content + '</div>';
    }).join('') + '</div><p>有摄入 ' + eaten.length + ' / 13 类 · 已回答 ' + rows.filter(item => item.count >= 0).length +
      ' 类 · 食玩共 ' + pieces(data).length + ' 个</p><div class="archive-bars">' + eaten.map(({food,count}) =>
      '<div><span>' + food.name + '</span><meter min="0" max="3" value="' + count + '">' + count + '</meter></div>').join('') +
      '</div><p class="muted">明确不摄入：' + (rows.filter(item => item.count === 0).map(item => item.food.name).join('、') || '无') +
      '<br>未回答：' + (rows.filter(item => item.count < 0).map(item => item.food.name).join('、') || '无') + '</p>';
  }

  function bag(data, interactive = false, extra = []) {
    return '<div class="archive-bag" aria-label="静态食玩袋"><div class="archive-seal"></div><div class="archive-bag-pieces">' +
      ([...pieces(data), ...extra].map(food => interactive ? button('food', ecologyArt(food.id), 'data-food="' + food.id + '" aria-label="查看' +
        food.name + '"') : ecologyArt(food.id)).join('') || '<span>本次没有食玩记录</span>') + '</div></div>';
  }

  function templates(data, qr, type, privateData, state) {
    const id = identity(data);
    const status = describe(data);
    const art = ecologyFingerprint.render(data, type === 'label', type === 'label');
    const foodIcons = foodRows(data).filter(item => item.count > 0);
    if (type === 'card') return '<article class="specimen specimen-card">' + brand('微生态身份卡') +
      '<div class="specimen-card-grid"><div><b class="specimen-id">' + id.displayId + '</b><small>' + id.dateTime + '</small>' + art +
      '</div><div><h3>我的微生态协同记录</h3><dl>' + pair('目标',status.goal) + pair('模式',status.mode) +
      pair('胶囊', (data.management.auth ? '已授权 · ' : '未授权 · ') + (data.management.receipt ? status.capsule : '待触发')) + pair('工程菌',status.response) + '</dl></div><div class="specimen-code">' + qr + '<small>扫码重新探索</small></div></div>' +
      '<div class="specimen-diet">' + foodIcons.map(({food}) => ecologyArt(food.id)).join('') +
      '<small>饮食资源 ' + foodIcons.length + ' / 13 类 · 2037 情境模拟</small></div>' + flow(data,true) + '</article>';
    if (type === 'label') return '<article class="specimen specimen-label">' + brand('') +
      '<div class="label-identity"><div><b>' + id.displayId + '</b><small>' + id.day + '</small></div>' + art + '</div>' +
      '<p>' + (status.participated ? '模式 ' + status.mode + ' · ' + (data.management.auth ? '已授权' : '未授权') +
      '<br>' + status.response : '尚未参与协同管理') + '</p>' + qr + '<small>扫码查看生态档案 · 模拟</small></article>';
    const shareable = state?.events.filter(event => event.decision &&
      (codes.includes(event.decision.action) || event.decision.action === 'missing')) ?? [];
    const pages = ['<article class="specimen specimen-a5">' + brand('个人生态档案') +
      '<div class="a5-identity"><div><h2>' + id.displayId + '</h2><p>' + id.dateTime + '</p>' + art +
      '</div><div class="specimen-code">' + qr + '<small>扫码重新探索我的生态世界</small></div></div>' +
      '<h2>饮食资源与领取清单</h2>' + foodList(data) + '<h2>静态食玩袋</h2>' + bag(data) + '<p class="a5-note">' + scientific + '</p></article>',
      '<article class="specimen specimen-a5">' + brand('微生态协同') + relations(data, { events: shareable.slice(0,12) }) +
      '<p class="a5-note">' + scientific + '</p></article>'];
    for (let end = shareable.length; end > 12; end -= 18) {
      const events = shareable.slice(Math.max(12,end - 18),end).reverse();
      pages.push('<article class="specimen specimen-a5">' + brand('较早的模拟协商记录') + '<ol class="archive-timeline">' +
        events.map(({time,decision}) => '<li>' + escape(time + ' · ' + decision.event + ' · ' + decision.reason) + '</li>').join('') + '</ol></article>');
    }
    if (privateData) {
      const list = stages.flatMap(stage => stage.fields).filter(field => !field.food && Object.hasOwn(privateData,field.key)).map(field =>
        pair(escape(field.label), escape(Array.isArray(privateData[field.key]) ? privateData[field.key].join('、') : privateData[field.key])));
      if (privateData.height && privateData.weight) list.unshift(pair('BMI', ((+privateData.weight) / (+privateData.height / 100) ** 2).toFixed(1)));
      if (['一个月内使用过','1–3 个月内使用过','正在使用'].includes(privateData.antibiotic)) {
        pages.push('<article class="specimen specimen-a5">' + brand('私人生态袋快照') + bag(data,false,[capsule]) + '</article>');
      }
      const notes = state.events.filter(event => event.decision).slice().reverse();
      if (notes.length) {
        for (let i = 0; i < notes.length; i += 18) pages.push('<article class="specimen specimen-a5">' +
          brand('私人协商记录 · ' + (i / 18 + 1)) + '<ol class="archive-timeline">' +
          notes.slice(i,i + 18).map(({time,decision}) => '<li>' + escape(time + ' · ' + decision.event + ' · ' + decision.reason) + '</li>').join('') + '</ol></article>');
      }
      if (list.length) pages.push('<article class="specimen specimen-a5">' + brand('私人问答附录') +
        '<p>仅包含在你主动选择的文件或打印件中。</p><dl class="archive-facts">' + list.join('') + '</dl></article>');
    }
    return pages.join('');
  }

  function renderOutput(container, data, token, type, privateData, state) {
    container.innerHTML = templates(data, ecologyQR.graphic(ecologyQR.url(token)), type, privateData, state);
  }

  let outputType = 'card';
  let archiveData;
  let archiveToken;
  let localArchive = false;
  let stateForExport;
  function view(token, state) {
    try {
      localArchive = token === undefined;
      if (!localArchive && !token) throw Error('缺少档案编码');
      archiveData = localArchive ? snapshot(state) : ecologyQR.decode(token);
      archiveToken = localArchive ? ecologyQR.encode(archiveData) : token;
      stateForExport = localArchive ? state : null;
    } catch (error) {
      clear();
      return '<section class="archive-page"><div class="archive-panel"><h1>无法打开这份档案</h1><p>' + escape(error.message) +
        '。请重新扫描完整的二维码。</p><a class="button" href="#portrait">打开 BioBalance</a></div></section>';
    }
    const data = archiveData;
    const id = identity(data);
    const qrUrl = ecologyQR.url(archiveToken);
    return '<section class="archive-page"><header class="archive-heading"><div>' + brand(localArchive ? '个人数字生态档案' : '只读纪念档案') +
      '<h1>' + id.displayId + '</h1><p>生成于 ' + id.dateTime + '</p></div>' + ecologyFingerprint.render(data) + '</header>' +
      '<div class="archive-actions">' + (localArchive ? profileLink + '<a class="button" href="#home">继续微生态管理</a><a class="button" href="#finish">结束体验</a>' :
        (exhibitionSession.current ? '<a class="button secondary" href="#portrait">返回当前体验</a>' : '') +
        '<button type="button" data-experience="restart" class="primary">开始新的独立体验</button>') + '</div>' +
      relations(data, stateForExport) + '<section class="archive-panel"><h2>食玩领取清单与资源构成</h2>' +
      foodList(data, true) + bag(data,true) + '<p class="muted">公开快照只呈现食玩，已省略抗生素等私人记录。</p><div data-food-info aria-live="polite"></div></section>' +
      '<section class="archive-panel"><h2>保存与打印</h2><div class="archive-actions">' +
      Object.entries(templateNames).map(([key,name]) => button('template',name,'data-template="' + key + '" aria-pressed="' + (key === outputType) + '"')).join('') +
      '</div><div class="archive-actions">' + button('png','下载 PNG') + button('pdf','下载 PDF') + button('print','打印') +
      '<a class="button secondary" data-archive-link href="' + escape(qrUrl) + '" target="_blank" rel="noopener">打开扫码链接</a></div>' +
      (localArchive ? '<label class="archive-private"><input type="checkbox" data-private> A5 可附上私人问答与完整协商记录</label>' : '') +
      '<p role="status" data-export-status></p><div class="archive-preview">' + templates(data,ecologyQR.graphic(qrUrl),outputType,null,stateForExport) +
      '</div></section><p class="archive-disclaimer">' + scientific + '</p></section>';
  }

  function profileTools() {
    const data = snapshot(exhibitionSession.current.managementState ?? { events: [], access: {}, stage: 'idle' });
    const answers = exhibitionSession.current.answers;
    const privateData = { ...data, privateMark: JSON.stringify(Object.entries(answers).sort(([a],[b]) => a.localeCompare(b))),
      antibiotic: ['一个月内使用过','1–3 个月内使用过','正在使用'].includes(answers.antibiotic) };
    return '<section class="ecology-info ecology-archive"><div class="ecology-info-title">' + ecologyFingerprint.render(privateData) +
      '<div><h2>我的生态指纹</h2><p>由本次问答和模拟协同操作生成。公开纪念版省略私人因素。</p></div></div>' +
      '<div class="archive-actions"><a class="button primary" href="#archive">生成个人生态档案</a>' +
      '<a class="button" href="#archive" data-output="label">打印实体标签</a><a class="button" href="#home">继续微生态管理</a>' +
      '<a class="button" href="#finish">结束体验</a></div><details><summary>查看食玩领取清单</summary>' + foodList(data) + '</details></section>';
  }

  function finish(state) {
    const data = snapshot(state);
    return '<section class="archive-page"><div class="archive-panel archive-heading"><div><h1>结束本次体验</h1><p>' +
      identity(data).displayId + '</p></div>' + ecologyFingerprint.render(data) + '</div><div class="archive-actions">' +
      '<a class="button primary" href="#archive" data-output="a5">保存个人档案</a><a class="button" href="#archive" data-output="card">打印身份卡</a>' +
      '<a class="button" href="#archive" data-output="label">打印实体标签</a>' + profileLink +
      '<button type="button" data-experience="end" class="danger">结束并清除数据</button></div></section>';
  }

  function clear() {
    archiveData = archiveToken = stateForExport = null;
    outputType = 'card';
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const toBlob = canvas => new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('无法生成图片')), 'image/png'));

  async function exportFile(action, wrap) {
    const release = exhibitionSession.protect();
    const messages = wrap.querySelector('[data-export-status]');
    const preview = wrap.querySelector('.archive-preview');
    const printRoot = document.createElement('div');
    printRoot.id = 'specimen-output';
    printRoot.dataset.template = outputType;
    const controls = [...wrap.querySelectorAll('[data-archive="png"],[data-archive="pdf"],[data-archive="print"],[data-template],[data-private]')];
    controls.forEach(control => { control.disabled = true; });
    preview.setAttribute('aria-busy', 'true');
    messages.textContent = '正在准备输出…';
    const type = outputType;
    const filename = identity(archiveData).displayId + '-' + type;
    let stylesheet;
    try {
      const include = localArchive && type === 'a5' && wrap.querySelector('[data-private]')?.checked;
      renderOutput(printRoot, archiveData, archiveToken, type, include ? exhibitionSession.current.answers : null, stateForExport);
      document.body.append(printRoot);
      if (action === 'print') {
        const [w,h] = dimensions[type];
        stylesheet = document.createElement('style');
        stylesheet.textContent = '@page{size:' + w + 'mm ' + h + 'mm;margin:0}';
        document.head.append(stylesheet);
        await document.fonts.ready;
        await new Promise(resolve => {
          window.addEventListener('afterprint', resolve, { once: true });
          try { window.print(); }
          catch (error) { window.removeEventListener('afterprint',resolve); throw error; }
        });
      } else {
        await document.fonts.ready;
        const images = [];
        for (const page of printRoot.children) images.push(await htmlToImage.toCanvas(page, { pixelRatio: 3, skipFonts: true }));
        if (action === 'pdf') {
          const pdf = await PDFLib.PDFDocument.create();
          for (const image of images) {
            const [w,h] = dimensions[type].map(mm => mm * 72 / 25.4);
            const page = pdf.addPage([w,h]);
            page.drawImage(await pdf.embedPng(image.toDataURL()), { x:0, y:0, width:w, height:h });
          }
          download(new Blob([await pdf.save()], {type:'application/pdf'}), filename + '.pdf');
        } else {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(...images.map(image => image.width));
          canvas.height = images.reduce((sum,image) => sum + image.height,0);
          let y = 0;
          for (const image of images) { canvas.getContext('2d').drawImage(image,0,y); y += image.height; }
          download(await toBlob(canvas), filename + '.png');
        }
      }
      messages.textContent = action === 'print' ? '已退出打印预览。' : '文件已准备好。';
    } catch {
      messages.textContent = '输出失败，请重新尝试。';
    } finally {
      printRoot.remove();
      stylesheet?.remove();
      controls.forEach(control => { control.disabled = false; });
      preview.removeAttribute('aria-busy');
      release();
    }
  }

  document.querySelector('#main').addEventListener('click', event => {
    const toOutput = event.target.closest('[data-output]');
    if (toOutput) outputType = toOutput.dataset.output;
    const target = event.target.closest('[data-archive]');
    if (!target) return;
    const wrap = target.closest('.archive-page');
    if (!wrap || !archiveData) return;
    const action = target.dataset.archive;
    if (action === 'food') {
      const food = foods.find(item => item.id === target.dataset.food);
      wrap.querySelector('[data-food-info]').innerHTML = '<div class="archive-food-info"><h3>' + food.name + ' · ' + food.category +
        '</h3><dl>' + pair('相关成分',food.components) + pair('与微生物的关系',food.relation) + pair('潜在代谢影响',food.effect) + '</dl></div>';
      wrap.querySelector('[data-food-info]').scrollIntoView({block:'nearest'});
    }
    if (action === 'template') {
      outputType = target.dataset.template;
      wrap.querySelectorAll('[data-template]').forEach(control => control.setAttribute('aria-pressed', String(control === target)));
      renderOutput(wrap.querySelector('.archive-preview'), archiveData, archiveToken, outputType,null,stateForExport);
    }
    if (['png','pdf','print'].includes(action) && !document.querySelector('#specimen-output')) exportFile(action,wrap);
  });

  return { view, profileTools, finish, clear };
})();
