const exhibitionArchive = (() => {
  const { foods, capsule } = ecologyData;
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
  const dimensions = { card: [85.6,54], label: [40,60], a5: [148,210] };
  const templateNames = { card: '彩色身份卡', label: '热敏标签', a5: 'A5 完整档案' };
  const button = (action, label, extra = '') => '<button type="button" data-archive="' + action + '" ' + extra + '>' + label + '</button>';
  const profileLink = '<a class="button secondary" href="#portrait">返回生态画像</a>';
  const scientific = '档案基于自述问答和 2037 情境模拟。生态指纹是生成式视觉标识。真实菌群组成、胆汁酸变化和健康状况均需专业检测。';

  const simulationCompleted = state => microbeWorkspace.completed();

  function snapshot(state) {
    const session = exhibitionSession.current;
    const decisions = state.events.flatMap(event => event.decision ? [event.decision] : []);
    const selected = decisions.find(decision => Number.isInteger(decision.mode));
    const analysis = decisions.find(decision => ['valid','range','missing','risk'].includes(decision.action))?.action;
    return {
      sessionId: session.sessionId, startedAt: session.startedAt, offset: session.offset,
      diet: session.ecologyProfile.diet,
      physicalBag: session.physicalBagRecognition?.confirmedCounts,
      physicalTransit: session.gutTransitSimulation,
      negotiation: session.microbeNegotiation?.saveAllowed === false ? null : session.microbeNegotiation,
      negotiationMark: microbeWorkspace.completed() && session.microbeNegotiation.saveAllowed !== false ? JSON.stringify([
        session.microbeNegotiation.first, session.microbeNegotiation.mode,
        session.microbeNegotiation.events, session.microbeNegotiation.run.light
       ]) : '',
      management: {
        mode: selected?.mode ?? -1, executionMode: state.receipt?.level ?? -1,
        auth: !!(state.access.metrics && state.access.ecosystem),
        receipt: state.receipt ? state.receipt.status === '模拟执行完成' ? 2 :
          state.receipt.status === '已接收，模拟执行中' ? 1 : 3 : 0,
        stage: stageKeys.indexOf(state.stage),
        completed: simulationCompleted(state),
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

  const foodRows = data => foods.map((food, i) => ({ food, count: data.diet[i] }))
    .filter(item=>item.food.id!=='walnut'||item.count>=0);
  const pieces = data => foodRows(data).flatMap(({food,count}) => Array.from({length:Math.max(0,count)}, () => food));
  const identity = data => exhibitionSession.identity(data.sessionId, new Date(data.startedAt), data.offset);
  const brand = title => '<div class="archive-brand"><b>BioBalance</b><small>Personal Ecology Specimen</small><strong>' + title + '</strong></div>';
  const pair = (a,b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>';

  function flow(data) {
    const m = data.management;
    return '<ol class="archive-flow">' +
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
    const zero = rows.filter(item=>item.count===0);
    const unanswered = rows.filter(item=>item.count<0);
    return '<div class="archive-food-list">' + eaten.map(({food,count}) => {
      const content = ecologyArt(food.id) + '<span>' + food.name + ' × ' + count + '<small>' + ['明确未摄入','每周第 1 档','每周第 2 档','每周第 3 档'][count] + '</small></span>';
      return interactive ? button('food', content, 'data-food="' + food.id + '"') : '<div>' + content + '</div>';
    }).join('') + '</div><p>有摄入 ' + eaten.length + ' / ' + rows.length + ' 类 · 已回答 ' + rows.filter(item => item.count >= 0).length +
      ' 类 · 不摄入 ' + zero.length + ' 类 · 未回答 ' + unanswered.length + ' 类 · 食玩共 ' + pieces(data).length + ' 个</p><div class="archive-bars">' + eaten.map(({food,count}) =>
      '<div><span>' + food.name + '</span><meter min="0" max="3" value="' + count + '">' + count + '</meter></div>').join('') +
      '</div><p class="muted">明确不摄入：' + (zero.map(item => item.food.name).join('、') || '无') +
      '<br>未回答：' + (unanswered.map(item => item.food.name).join('、') || '无') + '</p>';
  }

  function bag(data, interactive = false, extra = []) {
    return '<div class="archive-bag" aria-label="静态食玩袋"><div class="archive-seal"></div><div class="archive-bag-pieces">' +
      ([...pieces(data), ...extra].map(food => interactive ? button('food', ecologyArt(food.id), 'data-food="' + food.id + '" aria-label="查看' +
        food.name + '"') : ecologyArt(food.id)).join('') || '<span>本次没有食玩记录</span>') + '</div></div>';
  }

  const marks = {
    target: 'M12 3v18M3 12h18M12 6l6 6-6 6-6-6z',
    settings: 'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M9 3v6m5 0v6m-8 0v6',
    capsule: 'M6 18a4 4 0 0 1 0-6l6-6a4 4 0 0 1 6 6l-6 6a4 4 0 0 1-6 0zm3-9 6 6',
    microbe: 'M6 17a4 4 0 0 1 0-6l5-5a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0zM5 9l-2-2m7-2V2m8 6 3-1m-6 9 2 2M9 19v3m-5-8H1',
    person: 'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0zm-3 13v-2a7 7 0 0 1 14 0v2z',
    analysis: 'M9 4a4 4 0 0 0-6 4 4 4 0 0 0 0 7 5 5 0 0 0 9 4 5 5 0 0 0 9-4 4 4 0 0 0 0-7 4 4 0 0 0-6-4H9zm3 1v14m-5-8h2m6 2h2',
    chart: 'M3 3v18h18M7 17v-4m5 4V9m5 8V5'
  };
  const mark = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${marks[name]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  function cardTemplate(data, id, status, qr) {
    const m = data.management;
    const rows = foodRows(data);
    const eaten = rows.filter(item => item.count > 0);
    const stats = [
      ['target','我的调节目标',status.goal,m.mode >= 0],
      ['settings','我选择的代谢模式',status.mode,m.mode >= 0],
      ['capsule','光电胶囊授权',m.auth ? (m.receipt === 1 || m.receipt === 2 ? '已授权执行' : '已授权监测') : '未授权',m.auth],
      ['microbe','工程菌响应',status.response,m.receipt === 1 || m.receipt === 2]
    ];
    const steps = [
      ['person','提出需求',m.mode >= 0], ['analysis','AI 分析',m.analysis > 0],
      ['capsule','光电胶囊',m.receipt > 0], ['microbe','工程菌响应',m.receipt === 2], ['chart','生态反馈',m.completed]
    ];
    return `<article class="specimen specimen-card">
      <div class="specimen-masthead"><div><b><i aria-hidden="true">✦</i> BioBalance</b><small>Est. 2037</small></div>
        <div>Personal Ecology Specimen<small>个人微生态资源样本</small></div></div>
      <div class="specimen-card-grid"><div class="specimen-card-left">
        <div class="specimen-hero"><div><h2>微生态身份卡</h2><p>Microecology ID Card</p>
          <small>生态编号</small><b class="specimen-id">${id.displayId}</b><p class="specimen-date">生成时间　${id.dateTime}</p></div>
          ${ecologyFingerprint.specimen(data)}</div>
        <section class="specimen-diet"><div><h3>饮食资源构成</h3><div class="specimen-food-icons">
          ${eaten.map(({food}) => ecologyArt(food.id)).join('') || '<small>尚无食物记录</small>'}</div></div>
          <div class="specimen-food-count"><small>已记录饮食资源类别</small><strong>${eaten.length}</strong> / ${rows.length}</div></section>
        <section class="specimen-process"><h3>我的协同过程 <small>（模拟）</small></h3>
          <ol>${steps.map(([icon,label,done]) => `<li class="${done ? 'done' : ''}" aria-label="${label}${done ? '已完成' : '未完成'}"><span>${mark(icon)}</span>${label}</li>`).join('')}</ol></section>
      </div><div class="specimen-card-right">
        <section class="specimen-interaction"><div><h3>我的微生态协同记录</h3><p>My Microbiome Interaction</p></div>
        <dl>${stats.map(([icon,label,value,done]) => `<div class="${done ? 'done' : ''}">${mark(icon)}<div><dt>${label}</dt><dd>${value}</dd></div></div>`).join('')}</dl></section>
        <div class="specimen-scan"><small>扫码重新探索<br>我的生态世界 →</small>${qr}</div>
      </div></div>
    </article>`;
  }

  function physicalSummary(data, compact = false) {
    if (!data.physicalBag) return '';
    const transit = {slow:'偏慢', medium:'适中', fast:'偏快'};
    const items = Object.entries(physicalToys.labels).filter(([key]) => data.physicalBag[key] > 0)
      .map(([key,[name,id]]) => compact ? name + '×' + Number(data.physicalBag[key])
        : (id === 'bottled_drink' ? '▣ ' : ecologyArt(id)) + name + ' × ' + Number(data.physicalBag[key]) +
          (id ? (data.physicalBag[key] >= 2 ? '（较多摄入）' : '（有摄入）') : ''));
    return '<div class="toy-archive"><div>' + (items.join(' · ') || '无实体食玩') +
      '</div><div>转运模拟 ' + (transit[data.physicalTransit?.inferredTransit] || '未确定') +
      ' · 底胶 ' + (transit[data.physicalTransit?.selectedGel] || '未选') + '</div></div>';
  }

  function templates(data, qr, type, privateData, state) {
    const id = identity(data);
    const status = describe(data);
    if (type === 'card') return cardTemplate(data, id, status, qr);
    if (type === 'label') return `<article class="specimen specimen-label${data.physicalBag ? ' specimen-label-physical' : ''}">
      <div class="label-brand"><b>BioBalance</b><small>Personal Ecology Specimen</small><small>个人微生态资源样本</small></div>
      <div class="label-identity"><b>${id.displayId}</b><small>生成时间 ${id.dateTime}</small></div>
      ${ecologyFingerprint.specimen(data, true)}
      ${physicalSummary(data, true)}
      ${qr}<small class="label-scan">扫码重新探索你的生态世界</small>
    </article>`;
    const art = ecologyFingerprint.render(data);
    const shareable = state?.events.filter(event => event.decision &&
      (codes.includes(event.decision.action) || event.decision.action === 'missing')) ?? [];
    const pages = ['<article class="specimen specimen-a5">' + brand('个人生态档案') +
      '<div class="a5-identity"><div><h2>' + id.displayId + '</h2><p>' + id.dateTime + '</p>' + art +
      '</div><div class="specimen-code">' + qr + '<small>扫码重新探索我的生态世界</small></div></div>' +
      '<h2>饮食资源与领取清单</h2>' + foodList(data) + physicalSummary(data) + '<h2>静态食玩袋</h2>' + bag(data) + '<p class="a5-note">' + scientific + '</p></article>',
      '<article class="specimen specimen-a5">' + brand('微生态协同') + relations(data, { events: shareable.slice(0,12) }) +
      '<p class="a5-note">' + scientific + '</p></article>'];
    for (let end = shareable.length; end > 12; end -= 18) {
      const events = shareable.slice(Math.max(12,end - 18),end).reverse();
      pages.push('<article class="specimen specimen-a5">' + brand('较早的模拟协商记录') + '<ol class="archive-timeline">' +
        events.map(({time,decision}) => '<li>' + escape(time + ' · ' + decision.event + ' · ' + decision.reason) + '</li>').join('') + '</ol></article>');
    }
    if (privateData) {
      const list = questionnaireRules.privateRows(privateData).map(([label,value])=>pair(escape(label),escape(value)));
      if (privateData.height && privateData.weight) list.unshift(pair('BMI', ((+privateData.weight) / (+privateData.height / 100) ** 2).toFixed(1)));
      if (ecologyData.antibioticUsed(privateData.antibiotic)) {
        pages.push('<article class="specimen specimen-a5">' + brand('私人生态袋快照') + bag(data,false,[capsule]) + '</article>');
      }
      const notes = state.events.filter(event => event.decision).slice().reverse();
      if (notes.length) {
        for (let i = 0; i < notes.length; i += 18) pages.push('<article class="specimen specimen-a5">' +
          brand('私人协商记录 · ' + (i / 18 + 1)) + '<ol class="archive-timeline">' +
          notes.slice(i,i + 18).map(({time,decision}) => '<li>' + escape(time + ' · ' + decision.event + ' · ' + decision.reason) + '</li>').join('') + '</ol></article>');
      }
      for (const insight of questionnaireUI.printableInsights(privateData)) {
        pages.push('<article class="specimen specimen-a5 questionnaire-private-page">' + brand('私人微生态关联分析') + insight + '</article>');
      }
      for(let i=0;i<list.length;i+=16) pages.push('<article class="specimen specimen-a5">' + brand('私人问答附录') +
        '<p>仅包含在你主动选择的文件或打印件中。</p><dl class="archive-facts">' + list.slice(i,i+16).join('') + '</dl></article>');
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
  const outputLocked = data => !data.management.completed;
  const libraryKey = 'biobalance-archive-library-v1';
  let libraryError = '';
  function savedArchives() {
    try {
      const items=JSON.parse(localStorage.getItem(libraryKey)??'[]');
      return Array.isArray(items)?items.filter(item=>{
        try {return ecologyQR.decode(item.token).sessionId===item.data.sessionId;} catch {return false;}
      }).slice(0,10):[];
    } catch {return [];}
  }
  function remember(state) {
    if(!exhibitionSession.current?.ecologyProfile || !simulationCompleted(state)) return;
    const data=snapshot(state), token=ecologyQR.encode(data);
    const previous=savedArchives();
    const existing=previous.find(item=>item.data.sessionId===data.sessionId);
    if(existing && JSON.stringify(existing.data)===JSON.stringify(data)) return;
    try {
      localStorage.setItem(libraryKey,JSON.stringify([{data,token},...previous.filter(item=>item.data.sessionId!==data.sessionId)].slice(0,10)));
      libraryError='';
    } catch {libraryError='本机存储空间不足，档案未保存。请下载或打印自己的二维码后再开始下一位体验。';}
  }
  const toolbar = () => '<div class="archive-toolbar">'+profileLink+'<a class="button" href="#microbes">继续生态管理</a>'+
    (kioskPrint.enabled?button('printer-pair','工作人员配对'):'')+
    (exhibitionSession.current?'<button type="button" data-experience="restart">开始下一位体验</button>':'')+'</div>';
  const archiveTabs = (data,panel) => ['record','card','label'].map((key,index)=>
    '<a class="button" data-archive-tab="'+key+'" aria-current="'+(panel===key?'page':'false')+'" href="#archive/saved-'+data.sessionId+'~'+key+'">'+
    ['查看协商记录','查看生态身份卡','打印生态标签'][index]+'</a>').join('');
  function library(selected,panel) {
    const items=savedArchives();
    return '<section class="archive-library" aria-label="最近观众的生态档案"><h2>观众生态档案 <small>'+items.length+' / 10</small></h2>'+
      '<p class="archive-library-note">仅展示纪念档案，不展示问卷原始答案。最多保留十份，新增档案替换最旧的一份；已保存的二维码仍可独立查看纪念档案。</p>'+
      (libraryError?'<p role="alert">'+libraryError+'</p>':'')+
      (items.length?'<div class="archive-library-list">'+items.map(({data})=>{
        const id=identity(data);
        return '<article class="archive-entry" aria-current="'+(selected===data.sessionId)+'"><div class="archive-entry-top"><div><b>BioBalance</b><p>个人数字生态档案</p><h3>我的生态档案</h3><p>生态编号 '+id.displayId+'</p><p>生成于 '+id.dateTime+'</p></div>'+ecologyFingerprint.render(data)+'</div><div class="archive-actions">'+
          archiveTabs(data,selected===data.sessionId?panel:null)+'</div></article>';
      }).join('')+'</div>':'<p>还没有完成的档案。完成微生态管理的四个阶段后，本轮档案会自动保存到这里。</p>')+'</section>';
  }
  function view(token, state) {
    if(token===undefined) {
      clear();localArchive=true;
      return '<section class="archive-page">'+toolbar()+library(null)+'<p role="status" data-export-status></p></section>';
    }
    let panel='card';
    let currentArchive=false;
    try {
      const saved=token?.startsWith('saved-');
      if(saved) {
        const [id,tab]=token.slice(6).split('~');
        const item=savedArchives().find(item=>item.data.sessionId===id);
        if(!item) throw Error('这份档案已不在本机最近十份列表中，请扫描自己保存的二维码');
        archiveData=item.data;archiveToken=item.token;panel=tab;
        localArchive=true;
      } else {
        localArchive=token===undefined;
        if(!localArchive && !token) throw Error('缺少档案编码');
        archiveData=localArchive?snapshot(state):ecologyQR.decode(token);
        archiveToken=localArchive?ecologyQR.encode(archiveData):token;
        currentArchive=localArchive;
      }
      stateForExport=currentArchive?state:null;
      if(['card','label','a5'].includes(panel)) outputType=panel;
    } catch(error) {
      clear();
      return '<section class="archive-page"><h1>生态档案</h1><p role="alert">'+escape(error.message)+'</p>'+library(null)+profileLink+'</section>';
    }
    const data=archiveData, id=identity(data), locked=outputLocked(data), qrUrl=ecologyQR.url(archiveToken);
    const record=panel==='record'?(microbeWorkspace.summary(data.negotiation)||relations(data,stateForExport)):'';
    return '<section class="archive-page"'+(locked?' data-output-locked':'')+'>'+toolbar()+
      (localArchive?library(data.sessionId,panel):'')+
      '<header class="archive-heading"><div class="archive-cover-content"><div>'+brand(locked?'阶段性纪念预览':'个人数字生态档案')+
      '<h1>我的生态档案</h1><p>生态编号 '+id.displayId+'</p><p>生成于 '+id.dateTime+'</p></div>'+ecologyFingerprint.render(data)+'</div>'+
      '<div class="archive-actions">'+(localArchive?archiveTabs(data,panel):
        button('template','查看生态身份卡','data-template="card" aria-pressed="'+(outputType==='card')+'"'+(locked?' disabled':''))+
        button('template','打印生态标签','data-template="label" aria-pressed="'+(outputType==='label')+'"'+(locked?' disabled':'')))+
      '</div></header><div data-archive-record>'+record+'</div>'+
      (panel==='record'?'<p role="status" data-export-status></p>':
      '<section class="archive-panel"><h2>档案保存与输出</h2>'+
      (locked?'<p>请完成微生态工作区的环境监测、模式比较、资源协商和执行反馈四个阶段，再下载、打印或分享档案。</p>':'')+
      '<div class="archive-actions">'+button('template','查看完整档案','data-template="a5" aria-pressed="'+(outputType==='a5')+'"'+(locked?' disabled':''))+
      button('png','下载 PNG',locked?'disabled':'')+button('pdf','保存个人档案（PDF）',locked?'disabled':'')+
      (localArchive&&kioskPrint.enabled&&!locked?button('kiosk','打印一张')+button('printer-status','检查打印机'):'')+
      (!locked?button('print','系统打印')+'<a class="button secondary" data-archive-link href="'+escape(qrUrl)+'" target="_blank" rel="noopener">打开自己的扫码档案</a>':'')+'</div>'+
      (currentArchive&&!locked?'<label class="archive-private"><input type="checkbox" data-private> A5 可附上私人问答与完整协商记录</label>':'')+
      '<p role="status" data-export-status></p><div class="archive-preview">'+(locked?'':templates(data,ecologyQR.graphic(qrUrl),outputType,null,stateForExport))+
      '</div></section>')+'<p class="archive-disclaimer">'+scientific+'</p></section>';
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
    if (outputLocked(archiveData)) return;
    const release = exhibitionSession.protect();
    const messages = wrap.querySelector('[data-export-status]');
    const preview = wrap.querySelector('.archive-preview');
    const printRoot = document.createElement('div');
    printRoot.id = 'specimen-output';
    printRoot.dataset.template = outputType;
    const controls = [...wrap.querySelectorAll('[data-archive="png"],[data-archive="pdf"],[data-archive="print"],[data-template],[data-private]')];
    const previouslyDisabled=controls.filter(control=>control.disabled);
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
          const maxWidth=Math.max(...images.map(image=>image.width));
          const totalHeight=images.reduce((sum,image)=>sum+image.height,0);
          const scale=Math.min(1,16000/totalHeight,Math.sqrt(20000000/(maxWidth*totalHeight)));
          canvas.width=Math.ceil(maxWidth*scale);
          canvas.height=Math.ceil(totalHeight*scale);
          let y = 0;
          for (const image of images) { canvas.getContext('2d').drawImage(image,0,y,image.width*scale,image.height*scale); y += image.height*scale; }
          download(await toBlob(canvas), filename + '.png');
        }
      }
      messages.textContent = action === 'print' ? '已退出打印预览。' : '文件已准备好。';
    } catch {
      messages.textContent = '输出失败，请重新尝试。';
    } finally {
      printRoot.remove();
      stylesheet?.remove();
      controls.forEach(control => { control.disabled = previouslyDisabled.includes(control); });
      preview.removeAttribute('aria-busy');
      release();
    }
  }

  document.querySelector('#main').addEventListener('click', event => {
    const toOutput = event.target.closest('[data-output]');
    if (toOutput && toOutput.getAttribute('href')==='#archive') outputType = toOutput.dataset.output;
    const target = event.target.closest('[data-archive]');
    if (!target) return;
    const wrap = target.closest('.archive-page');
    if (!wrap) return;
    const action = target.dataset.archive;
    if(action==='printer-pair') {
      if(!kioskPrint.enabled || !localArchive) return;
      kioskPrint.pair().then(text=>{wrap.querySelector('[data-export-status]').textContent=text;});
      return;
    }
    if(!archiveData) return;
    if (['kiosk','printer-status','printer-pair'].includes(action)) {
      if (!kioskPrint.enabled || !localArchive || (action==='kiosk' && outputLocked(archiveData))) return;
      const wrap = target.closest('.archive-page');
      const status = wrap.querySelector('[data-export-status]');
      if (action !== 'kiosk') {
        (action === 'printer-pair' ? kioskPrint.pair() : kioskPrint.status()).then(text => {status.textContent=text;});
        return;
      }
      const sessionId = exhibitionSession.current?.sessionId;
      const data = archiveData;
      const stillCurrent = () => exhibitionSession.current?.sessionId === sessionId && wrap.isConnected;
      const release = exhibitionSession.protect();
      const output = document.createElement('div');
      output.style.cssText='position:fixed;left:-10000px;top:0';
      renderOutput(output,data,archiveToken,'label',null,stateForExport);
      document.body.append(output);
      target.disabled=true;
      document.fonts.ready.then(() => kioskPrint.print(output.firstElementChild,stillCurrent,identity(data).displayId))
        .then(message => {status.textContent=message;})
        .catch(() => {status.textContent='打印服务不可用。若已确认打印，请先检查是否出纸。';})
        .finally(() => {output.remove(); target.disabled=false; release();});
      return;
    }

    if (action === 'food') {
      const food = foods.find(item => item.id === target.dataset.food);
      wrap.querySelector('[data-food-info]').innerHTML = '<div class="archive-food-info"><h3>' + food.name + ' · ' + food.category +
        '</h3><dl>' + pair('相关成分',food.components) + pair('与微生物的关系',food.relation) + pair('潜在代谢影响',food.effect) + '</dl></div>';
      wrap.querySelector('[data-food-info]').scrollIntoView({block:'nearest'});
    }
    if (action === 'template') {
      if(outputLocked(archiveData)) return;
      outputType = target.dataset.template;
      wrap.querySelector('[data-archive-record]')?.replaceChildren();
      if(location.hash.startsWith('#archive/saved-')) history.replaceState(null,'','#archive/saved-'+archiveData.sessionId+'~'+outputType);
      wrap.querySelectorAll('[data-template]').forEach(control => control.setAttribute('aria-pressed', String(control === target)));
      renderOutput(wrap.querySelector('.archive-preview'), archiveData, archiveToken, outputType,null,stateForExport);
    }
    if (['png','pdf','print'].includes(action) && !document.querySelector('#specimen-output')) exportFile(action,wrap);
  });

  function negotiationView(state) {
    const record=microbeWorkspace.summary(exhibitionSession.current?.microbeNegotiation);
    return record || relations(snapshot(state),state);
  }
  return { view, remember, clear, simulationCompleted, negotiationView };
})();
