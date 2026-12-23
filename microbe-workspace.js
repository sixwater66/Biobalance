const microbeWorkspace = (() => {
  const goals = ['稳住基础供给','协调多类底物','探索更高发酵通量'];
  const stages = ['环境监测','模式比较','资源协商','执行反馈'];
  const modes = [
    {name:'低负荷维护', art:'leaf', cost:1, substrate:'少量混合可发酵底物', path:'低量底物 → 基础发酵', roles:'基础降解与底物利用', products:'示意短链脂肪酸', tradeoff:'优先维持稳定，模拟通量较低。', context:'资源较少或需要保守运行时。'},
    {name:'稳态协同', art:'pulse', cost:3, substrate:'蔬菜、全谷、豆类及适量抗性淀粉', path:'混合底物 → 多条降解路径 → 交叉喂养', roles:'初级降解者与利用中间产物的微生物', products:'示意乙酸、丙酸、丁酸', tradeoff:'兼顾多样底物与通量，需要协作条件。', context:'多类资源可用且希望保持协作时。'},
    {name:'高通量发酵', art:'target', cost:5, substrate:'抗性淀粉、菊粉、低聚果糖、β-葡聚糖', path:'多种底物 → 初级降解 → 中间产物 → 交叉喂养', roles:'不同底物的降解者及中间产物利用者', products:'示意乙酸、丙酸、丁酸', tradeoff:'模拟通量较高，可能伴随更多产气与腹胀。', context:'底物和协作条件充足时。'}
  ];
  const sources = [
    ['光学读写与无线通信','研究原型展示了读取报告信号与控制表达的概念。此处的融合设备、安全管理和位置判断是情境设定。','https://doi.org/10.1038/s41564-025-02057-w'],
    ['肠内环境传感','传感装置研究支持探索局部氧化还原环境。仪表中的 pH、温度和 ORP 均为模拟，不代表这个展品实际测量。','https://doi.org/10.1038/s41928-025-01411-4'],
    ['报告信号','研究通过光电检测读取生物发光。亮度代表示意报告信号，不表示菌群数量。','https://doi.org/10.1038/s41586-023-06369-x'],
    ['纤维与交叉喂养','底物结构影响利用路径。部分微生物可利用其他微生物产生的中间产物。','https://doi.org/10.1016/j.chom.2018.05.012'],
    ['底物与产物差异','体外结果提示不同底物可引起不同群落变化，个体反应不能用统一比例预测。','https://doi.org/10.1038/ismej.2017.196'],
    ['短链脂肪酸','乙酸、丙酸和丁酸由多种路径产生。这里的箭头表示过程，不预测体内浓度。','https://doi.org/10.1038/s41579-025-01183-w'],
    ['转运与生态','研究讨论转运时间与菌群代谢之间的联系。当前流程没有测量你的实际转运速度。','https://www.nature.com/articles/nmicrobiol201693'],
    ['胆汁酸与信号','BSH 参与部分结合胆汁酸的转化。胆汁酸可参与 FXR、TGR5 信号，表达状态本身不能说明胆汁酸水平改善。','https://pmc.ncbi.nlm.nih.gov/articles/PMC11309583/']
  ];
  const fresh = () => ({step:0, goal:null, scan:null, scanDenied:false, condition:0, paused:false, saveAllowed:true, mode:null, first:null, decisions:{}, events:[], run:null});
  const get = () => exhibitionSession.current?.microbeNegotiation ?? fresh();
  const budget = () => 6 + ['greens','oats','soy','lemon'].filter(id =>
    questionnaireRules.dietCount(exhibitionSession.current?.answers ?? {},id)>0).length;
  const requests = mode => [
    {id:'fiber', who:'原有菌群', name:'分配可发酵底物', need:modes[mode].substrate, why:'为初级降解提供资源。', effect:'建立基础发酵路径。', denied:'本模式缺少底物。', cost:modes[mode].cost, required:true},
    {id:'cooperate', who:'原有菌群', name:'分配菌群协作资源', need:'为后续利用中间产物保留份额', why:'分担不同降解环节。', effect:'支持多群体协作。', denied:'协作路径受限。', cost:mode === 2 ? 2 : 1, required:mode > 0},
    {id:'light', who:'工程菌', name:'开放胶囊光控窗口', need:'执行阶段单独授权', why:'获得模拟控制信号。', effect:'使模拟响应成为可能。', denied:'工程菌保持待机。', cost:1, required:false},
    ...(mode === 2 ? [{id:'load', who:'原有菌群', name:'控制资源竞争', need:'独立分配份额', why:'高通量增加资源压力。', effect:'维持较高通量。', denied:'当前模式负担过高。', cost:1, required:true}] : []),
    {id:'context', who:'工程菌', name:'分配工程菌运行资源', need:'独立资源与共存边界', why:'在场景允许时展示 BSH 相关功能。', effect:'与光控窗口共同支持模拟表达。', denied:'本轮不展示功能表达。', cost:1, required:false}
  ];
  function allocation(s, mode=s.mode) {
    if (mode == null) return {resident:0, engineered:0, unmet:[], valid:false};
    const cards=requests(mode);
    const yes=cards.filter(r=>s.decisions[r.id]===true);
    const sum=who=>yes.filter(r=>r.who===who).reduce((n,r)=>n+r.cost,0);
    const resident=sum('原有菌群'), engineered=sum('工程菌');
    const unmet=cards.filter(r=>s.decisions[r.id]!==true);
    return {resident,engineered,unmet,total:budget(),valid:resident+engineered<=budget() && !unmet.some(r=>r.required)};
  }
  const btn=(action,label,value='',disabled=false)=>`<button type="button" data-microbe="${action}" data-value="${value}" ${disabled?'disabled':''}>${label}</button>`;
  const elapsed=t=>t ? Date.now()-t : 0;
  const scanStage=s=>Math.min(5, Math.floor(elapsed(s.scan)/650));
  const runStage=s=>s.run ? Math.min(5,Math.floor(elapsed(s.run.at)/550)+1) : 0;
  const metricVisual = {
    'pH': '<meter aria-label="模拟 pH 刻度" min="0" max="14" value="6.7"></meter>',
    '温度': '<svg class="mw-trace" viewBox="0 0 100 30" role="img" aria-label="模拟温度趋稳"><polyline points="0,22 25,16 50,11 75,10 100,10"/></svg>',
    '报告信号': '<svg class="mw-trace" viewBox="0 0 100 30" role="img" aria-label="模拟报告信号被读取"><polyline points="0,27 25,26 50,18 75,9 100,10"/></svg>'
  };
  function environment(s) {
    const step=scanStage(s);
    const metrics=[
      ['pH','6.7','模拟局部酸碱环境',2],
      ['温度','37.0 °C','模拟局部温度',2],
      ['氧化还原电位','−180 mV','模拟局部还原环境',3],
      ['报告信号','18 相对单位','模拟工程菌报告信号',4],
      ['胶囊状态','无线已连接','接收模拟数据 · LED 待授权',5]
    ];
    return `<p>授权胶囊读取本轮的环境与报告信号。</p>
      <div class="mw-actions">${btn('scan','授权扫描','',!!s.scan)}${btn('denyScan','暂不授权','',!!s.scan||s.scanDenied)}${btn('step','继续比较模式',1,step<5)}</div>
      <div class="mw-sensors"><div class="mw-device ${s.scan&&step<5?'mw-scanning':''}">
      <svg viewBox="0 0 250 132" role="img" aria-label="模拟光电胶囊"><rect x="17" y="28" width="216" height="76" rx="38" fill="#dce9c6" stroke="#365b43" stroke-width="3"/><path d="M120 28v76m-72-38h51m41 0h62" stroke="#365b43" stroke-width="3"/><circle cx="71" cy="66" r="11" fill="#439c69"/><circle cx="173" cy="66" r="12" fill="#eccd78"/></svg>
      <strong>${!s.scan?(s.scanDenied?'暂未授权':'等待扫描授权'):step<5?'正在读取模拟环境…':'扫描完成'}</strong></div>
      ${metrics.map(([name,v,desc,at])=>`<article><details><summary>${name} · ${step>=at?v:'等待读取'}</summary><p>${desc} · 情境模型</p></details>${step>=at?(metricVisual[name]??''):''}</article>`).join('')}</div>
      <details><summary>胶囊功能与技术边界</summary><p>环境监测、报告信号读取、LED 光控、无线通信、位置判断与安全管理是六项场景功能。后两项属于整合设想。这里没有检测实际菌群组成、胆汁酸浓度、人体能量消耗或肠道转运速度。</p></details>
      `;
  }
  function comparison(s) {
    return `<div class="mw-actions" aria-label="调节目标">${goals.map((goal,i)=>btn('goal',s.goal===i?'已选 · '+goal:goal,i,s.goal===i)).join('')}</div>
      <p>本轮目标：${goals[s.goal] ?? '尚未选择'}。可供分配 <strong>${budget()} 模拟资源点</strong>。供给随当前饮食记录中的纤维类食物变化。</p>
      <div class="mw-modes" tabindex="0" aria-label="横向比较三个模式">${modes.map((m,i)=>`<article class="${s.mode===i?'mw-selected':''}">${icon(m.art)}<h3>${m.name}</h3>
      <div class="mw-food">${[['greens'],['oats','soy','greens'],['oats','soy','lemon']][i].map(ecologyArt).join('')}</div><p>菌群能利用的食物原料：${m.substrate}</p><strong>底物需求 ${m.cost} 点</strong><p>运行条件：足额供给${i>0?'并满足交叉喂养需求':''}。</p><meter min="0" max="${budget()}" value="${m.cost}"></meter>
      <details ${s.mode===i?'open':''}><summary>路径、条件与代价</summary><p>${m.path}</p><p>${m.roles} · ${m.products}</p><p>${m.tradeoff} ${m.context}</p></details>
      ${btn('mode',s.mode===i?'已选择':'选择此模式',i,s.mode===i)}</article>`).join('')}</div>
      <details><summary>什么是高通量代谢？</summary><p>人体总能量消耗包含基础代谢、食物热效应和身体活动。耐力运动期间能量周转可升高，不能由此推断肠道发酵效率。本工作区的通量指模拟微生物处理底物的速度。</p><a href="https://pubmed.ncbi.nlm.nih.gov/37557979/" target="_blank" rel="noopener">耐力活动能量周转研究</a></details>
      <details><summary>食物如何转化成代谢产物？</summary><p>全谷物、豆类、蔬果中的可发酵成分可以参与生成乙酸。蔬菜、豆类、全谷物和部分低聚糖也可参与丙酸生成。冷却米饭或土豆中的抗性淀粉、全谷、豆类和菊粉可为部分丁酸生成路径提供原料。</p><p>一种菌产生的中间产物可以成为另一种菌的食物，这就是交叉喂养。食物与产物没有固定的一对一关系。</p></details>
      <div class="mw-actions">${btn('step','开始资源协商',2,s.mode==null)}</div>`;
  }
  function ring(value,label) {
    return `<div class="mw-ring" style="--portion:${value}%" role="img" aria-label="${label} ${value}%"><strong>${value}%</strong></div>`;
  }
  function resourceBar(a) {
    const total=a.total ?? budget();
    return `<div class="mw-bar" aria-label="模拟资源分配"><i style="width:${100*a.resident/total}%"></i><i style="width:${100*a.engineered/total}%"></i></div>
      <div class="mw-allocation"><span>原有菌群 <b>${a.resident} 点</b></span><span>工程菌 <b>${a.engineered} 点</b></span><span>余额 <b>${total-a.resident-a.engineered} 点</b></span></div>`;
  }
  function negotiate(s) {
    const a=allocation(s);
    const decided=requests(s.mode).every(r=>Object.hasOwn(s.decisions,r.id));
    const cards=requests(s.mode);
    const index=Math.min(s.condition??0,cards.length-1);
    const r=cards[index];
    const alt=s.mode>0 && (a.resident+a.engineered>budget() || a.unmet.some(r=>r.required && s.decisions[r.id]===false));
    return `<p><strong>${modes[s.mode].name}</strong> · 条件 ${index+1}/${cards.length}</p>
      <div class="mw-requests"><article data-request="${r.id}">
        <span>${r.who} · ${r.id==='fiber'?'工作原料':['cooperate','load'].includes(r.id)?'生态负担':'局部环境'} · ${r.cost} 点${r.required?' · 必要':''}</span>
        <div class="mw-request-art ${r.who==='工程菌'?'mw-engineered':''}">${icon(r.who==='原有菌群'?'leaf':'pulse')}</div><h3>${r.name}</h3><p>${r.need}。${r.why} ${r.effect}</p><p>拒绝后：${r.denied}</p>
        <output data-swipe-hint>${s.decisions[r.id]===true?'已同意':s.decisions[r.id]===false?'已拒绝':'待决定'}</output>
        <div class="mw-actions">${btn('accept','同意提供',r.id)}${btn('reject','不同意',r.id)}</div></article></div>
      <div class="mw-actions mw-gesture"><span>← 左划同意</span><span>右划不同意 →</span></div>
      <div class="mw-actions">${btn('condition','上一个条件',index-1,index===0)}${btn('condition','下一个条件',index+1,index===cards.length-1)}</div>
      ${resourceBar(a)}
      <p role="status">${a.valid?'满足运行条件。':'尚未满足运行条件。'} ${a.unmet.filter(r=>r.required).map(r=>r.name).join('、')}</p>
      <div class="mw-actions">${alt?btn('lower','降为'+modes[s.mode-1].name,s.mode-1)+btn('step','重新比较',1):''}
      ${btn('step','进入执行',3,!decided||!a.valid)}</div>`;
  }
  function changes(s) {
    const {resident,engineered,total}=s.run.allocation;
    const mode=s.run.mode;
    const coop=Number(s.decisions.cooperate===true);
    const rows=[
      ['可用资源余额',total,total-resident-engineered],
      ['原有菌群获得资源',0,resident],
      ['工程菌光控响应',0,Number(s.run.light)],
      ['乙酸路径指数',0,Math.min(10,resident)],
      ['丙酸路径指数',0,Math.min(10,mode+1+coop)],
      ['丁酸路径指数',0,Math.min(10,(mode+1)*coop)]
    ];
    return `<details open><summary>代谢变化对比 · 相对模拟指数</summary>
      ${rows.map(([name,before,after])=>`<p><strong>${name}</strong> · ${before} → ${after}<br>
      <meter min="0" max="10" value="${before}" aria-label="${name}执行前"></meter>
      <meter min="0" max="10" value="${after}" aria-label="${name}执行后"></meter></p>`).join('')}</details>`;
  }
  const signals=['观众授权','胶囊接收','LED 输出','工程菌响应','模拟反馈'];
  function execution(s) {
    const stage=runStage(s);
    const capable=s.decisions.light===true && s.decisions.context===true;
    const active=Boolean(s.run?.light);
    const a=allocation(s);
    const sourceCharts = `<section class="mw-source-charts"><h3>趋势与原有菌群</h3><p>2037 情境样本 · 非本轮执行前后测量</p>
      <div class="two"><section class="mw-panel"><h3>近 7 天代谢趋势</h3>${chart('metabolism',7)}</section>
      <section class="mw-panel"><h3>原有菌群生态</h3><div class="eco"><div class="ring"><span>示例</span></div><ul><li>核心菌群 <b>48%</b></li><li>协同菌群 <b>30%</b></li><li>其他菌群 <b>22%</b></li></ul></div></section></div></section>`;
    return `<p>当前模式 · <strong>${modes[s.mode].name}</strong></p>
      <ol class="mw-signal">${signals.map((label,i)=>`<li class="${(i<stage&&(active||i===0||i===4))?'mw-lit':''}">
      ${!active&&i>0&&i<4&&s.run?label+' · 未启用':label}</li>`).join('')}</ol>
      <svg class="mw-flow ${active&&stage>=3?'mw-flow-active':''}" viewBox="0 0 560 185" role="img" aria-label="肠道、食物原料、胶囊、菌群与代谢产物的模拟协作">
        <path fill="none" stroke="#ddd1ac" stroke-width="15" stroke-linecap="round" d="M39 134Q18 134 18 108V52Q18 12 62 12H502Q540 12 540 55V102Q540 134 501 134H360Q326 134 326 158v14"/>
        <g fill="#ba9359"><circle cx="371" cy="132" r="6"/><circle cx="393" cy="145" r="4"/><circle cx="411" cy="127" r="5"/></g>
        <text x="452" y="153" text-anchor="middle" fill="#514331" font-size="14">代谢产物</text>
        <g fill="none" stroke-width="5"><path d="M62 82h140m110 0h170" stroke="#6a9b65"/><path class="mw-led" d="M240 35h180v35" stroke="#d2a549"/></g>
        <g fill="#e0ead0" stroke="#467550" stroke-width="3"><circle cx="61" cy="82" r="22"/><ellipse cx="255" cy="82" rx="53" ry="29"/><rect x="150" y="22" width="90" height="26" rx="13"/><ellipse cx="493" cy="82" rx="48" ry="27"/></g>
        <g fill="#284a37" text-anchor="middle" font-size="14"><text x="61" y="87">底物</text><text x="255" y="87">原有菌群</text><text x="195" y="40">光电胶囊</text><text x="493" y="87">工程菌</text></g>
      </svg>
      ${resourceBar(a)}
      ${stage===5?`<h3>模拟反馈 · 已完成</h3><p>原有菌群按所选路径参与模拟发酵。${active?'工程菌模拟报告信号已响应，展示 BSH 相关功能。':'工程菌待机，本轮无光控表达。'}</p>
        ${active?sourceCharts:''}${changes(s)}<p>未满足：${a.unmet.map(r=>r.name).join('、')||'无'}。</p><a class="button primary" href="#archive">查看个人生态档案</a>`:
        s.run?'<p role="status">协同模拟进行中…</p>':`<div class="mw-actions">${btn('run','授权胶囊光控',1,!capable||s.paused)}${btn('run','仅运行原有菌群',0,s.paused)}</div>
        ${capable?'':'<p>工程菌缺少光控窗口或表达条件，可以回到资源协商调整。</p>'}`}`;
  }
  function view() {
    const s=get();
    const unlocked=[true,scanStage(s)===5,s.mode!=null,allocation(s).valid && s.mode!=null && requests(s.mode).every(r=>Object.hasOwn(s.decisions,r.id))];
    return `<section class="mw"><header><p>2037 情境模拟</p><h1>微生态协商工作区</h1><p>协调肠道资源，决定本轮模拟发酵策略。</p></header>
      <details><summary>状态、授权与帮助</summary><p>当前模式：${modes[s.mode]?.name??'尚未选择'} · ${s.paused?'管理已暂停':s.run?'已启动执行':'等待执行'} · ${s.scan?'已授权扫描':'未授权扫描'} · ${s.run?.light?'已授权光控':'未授权光控'}</p>
      <div class="mw-actions">${btn('pause',s.paused?'恢复管理':'暂停管理')}${btn('revokeScan','撤回环境扫描','',!s.scan)}
      ${btn('revokeLight','撤回光控','',!s.run?.light)}${btn('save',s.saveAllowed===false?'授权保存协商档案':'取消保存协商档案')}</div>
      <p>读数、资源和代谢输出属于 2037 情境模拟。设备或流程异常可查看<a href="#exception">状态说明与专业评估入口</a>。</p></details>
      <nav aria-label="协商阶段">${stages.map((label,i)=>`<button type="button" data-microbe="step" data-value="${i}" aria-current="${i===s.step?'step':'false'}" ${unlocked[i]?'':'disabled'}>${label}</button>`).join('')}</nav>
      <section class="mw-panel mw-stage-${s.step}"><h2>${stages[s.step]}</h2>${[environment,comparison,negotiate,execution][s.step](s)}</section>
      <details class="mw-references"><summary>科学依据与模拟边界</summary>${sources.map(([name,body,url])=>`<p><strong>${name}</strong> · ${body} <a href="${url}" target="_blank" rel="noopener">研究来源</a></p>`).join('')}</details></section>`;
  }
  function mount(main, refresh) {
    let timer, drag;
    const repaint=()=>{
      if(location.hash.split('/')[0]!=='#microbes') return;
      refresh();
    };
    function tick() {
      clearInterval(timer);
      const s=get();
      if(location.hash!=='#microbes' || !(s.scan&&scanStage(s)<5 || s.run&&runStage(s)<5)) return;
      const interval=setInterval(()=>{
        const current=get();
        if(location.hash!=='#microbes' || !(current.scan&&scanStage(current)<5 || current.run&&runStage(current)<5)) clearInterval(interval);
        repaint();
      },660);
      timer=interval;
    }
    window.addEventListener('hashchange',tick);
    function act(action,value) {
      const s=structuredClone(get());
      if(action==='goal') s.goal=Number(value);
      else if(action==='scan' && !s.scan && !s.paused) {s.scan=Date.now();s.scanDenied=false;}
      else if(action==='denyScan' && !s.scan) s.scanDenied=true;
      else if(action==='pause') {s.paused=!s.paused;if(s.paused&&runStage(s)<5)s.run=null;}
      else if(action==='revokeScan') {s.scan=null;s.scanDenied=true;s.run=null;s.step=0;}
      else if(action==='revokeLight') s.run=null;
      else if(action==='save') s.saveAllowed=s.saveAllowed===false;
      else if(action==='condition'&&s.mode!=null) s.condition=Math.max(0,Math.min(Number(value),requests(s.mode).length-1));
      else if(action==='step') {
        const step=Number(value);
        if(step===1&&scanStage(s)<5 || step===2&&s.mode==null ||
           step===3&&(!allocation(s).valid||!requests(s.mode).every(r=>Object.hasOwn(s.decisions,r.id)))) return;
        s.step=step;
      } else if(action==='mode'||action==='lower') {
        const mode=Number(value);
        if(s.mode===mode) return;
        s.first ??= mode;
        const previous=s.mode==null?[]:requests(s.mode);
        const keep=requests(mode).filter(r=>previous.some(old=>old.id===r.id &&
          (old.cost===r.cost||s.decisions[r.id]===true&&old.cost>=r.cost)));
        s.decisions=Object.fromEntries(keep.filter(r=>Object.hasOwn(s.decisions,r.id)).map(r=>[r.id,s.decisions[r.id]]));
        s.mode=mode;
        s.condition=Math.max(0,requests(mode).findIndex(r=>!Object.hasOwn(s.decisions,r.id)));
        s.run=null;
        s.events.push({kind:action, mode});
        if(action==='lower') s.step=2;
      } else if(action==='accept'||action==='reject') {
        if(s.mode==null||!requests(s.mode).some(r=>r.id===value)) return;
        const agree=action==='accept';
        const cards=requests(s.mode);
        s.condition=Math.min(cards.length-1,cards.findIndex(r=>r.id===value)+1);
        const changed=s.decisions[value]!==agree;
        s.decisions[value]=agree;
        if(changed) {s.run=null;s.events.push({kind:action,id:value,mode:s.mode});}
      } else if(action==='run'&&!s.paused&&!s.run&&allocation(s).valid&&requests(s.mode).every(r=>Object.hasOwn(s.decisions,r.id))) {
        const light=value==='1';
        if(light&&!(s.decisions.light&&s.decisions.context)) return;
        s.run={at:Date.now(),light,mode:s.mode,allocation:allocation(s)};
        s.events.push({kind:'run',mode:s.mode, light});
      } else return;
      const audit = {scan:'授权环境扫描',denyScan:'暂不授权扫描',pause:s.paused?'暂停管理':'恢复管理',
        revokeScan:'撤回环境扫描授权',revokeLight:'撤回光控授权',
        save:s.saveAllowed?'授权保存协商档案':'取消保存协商档案'};
      if(audit[action]) s.events.push({kind:'authorization', label:audit[action], mode:s.mode});
      exhibitionSession.update({microbeNegotiation:s});
      repaint();
      tick();
    }
    main.addEventListener('click',e=>{
      const control=e.target.closest('[data-microbe]');
      if(control) act(control.dataset.microbe,control.dataset.value);
    });
    main.addEventListener('pointerdown',e=>{
      const card=e.target.closest('[data-request]');
      if(!card||e.target.closest('button')||!e.isPrimary||e.button!==0) return;
      drag={card,x:e.clientX,y:e.clientY,id:e.pointerId};
      card.setPointerCapture(e.pointerId);
    });
    main.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId) return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)<Math.abs(e.clientY-drag.y)) return;
      drag.card.style.transform=`translateX(${Math.max(-85,Math.min(85,dx))}px)`;
      drag.card.querySelector('output').textContent=dx<0?'同意提供':'不同意';
    });
    for(const type of ['pointerup','pointercancel']) main.addEventListener(type,e=>{
      if(!drag||drag.id!==e.pointerId) return;
      const {card,x,y}=drag;
      drag=null;
      card.style.transform='';
      card.querySelector('output').textContent='';
      const dx=e.clientX-x;
      if(type==='pointerup'&&Math.abs(dx)>Math.max(55,Math.abs(e.clientY-y))) act(dx<0?'accept':'reject',card.dataset.request);
    });
    return {view,tick};
  }
  function summary(s) {
    if(!s?.run || s.saveAllowed===false || runStage(s)<5) return '';
    const names=Object.fromEntries(requests(s.mode).map(r=>[r.id,r.name]));
    const count=requests(s.run.mode).length;
    const accepted=count-s.run.allocation.unmet.length;
    return `<section class="archive-panel mw-record"><h2>我的微生态协同记录</h2>
      <div class="mw-record-hero"><div><p>2037 情境模拟</p><p>本轮调节目标</p><strong>${goals[s.goal]??modes[s.first].name}</strong><p>最终模式 · <b>${modes[s.run.mode].name}</b></p></div></div>
      <div class="mw-record-stat"><div><h3>协商需求</h3><p>已同意 ${accepted} / ${count} 项</p><progress value="${accepted}" max="${count}" aria-label="已同意需求"></progress></div>${ring(Math.round(100*accepted/count),'需求同意比例')}</div>
      <div class="mw-record-tabs">
      <input type="radio" id="mw-record-log" name="mw-record-tab" checked><label for="mw-record-log">协商档案</label>
      <input type="radio" id="mw-record-resources" name="mw-record-tab"><label for="mw-record-resources">资源分配</label>
      <input type="radio" id="mw-record-result" name="mw-record-tab"><label for="mw-record-result">执行结果</label>
      <div class="mw-record-log"><h3>协商时间线</h3>
      <ol class="mw-timeline">${s.events.map(e=>`<li>${icon(e.id==='light'||e.id==='context'?'pulse':'leaf')}<details><summary>${({authorization:e.label,mode:'选择 '+modes[e.mode]?.name,lower:'条件不足，调低为 '+modes[e.mode]?.name,accept:'同意 '+names[e.id],reject:'暂不提供 '+names[e.id],run:e.light?'授权光控并执行':'执行原有菌群路径，工程菌待机'})[e.kind]}</summary><p>${modes[e.mode]?.name??'环境监测'}${e.id?' · '+requests(e.mode).find(r=>r.id===e.id)?.need:''}</p></details></li>`).join('')}</ol>
      </div><div class="mw-record-resources"><h3>资源分配</h3>${resourceBar(s.run.allocation)}</div><div class="mw-record-result">${changes(s)}<p>${s.run.light?'胶囊已授权 · 工程菌模拟响应':'胶囊未授权光控 · 工程菌待机'}。未满足：${s.run.allocation.unmet.map(r=>r.name).join('、')||'无'}。</p></div></div></section>`;
  }
  function dashboard() {
    const s=get(), mode=modes[s.mode]?.name??'未选择';
    const complete=runStage(s)===5;
    const a=s.mode==null?null:allocation(s);
    const entries=[
      ['体验状态',s.paused?'管理暂停':complete?'本轮已完成':stages[s.step]],
      ['代谢模式',mode],
      ['肠道环境',scanStage(s)===5?'pH 6.7 · 37.0 °C · ORP −180 mV':'等待扫描'],
      ['原有菌群',a?a.resident+' 模拟资源点':'等待协商'],
      ['工程菌',s.run?.light?(complete?'已完成模拟响应':'响应中'):'待机']
    ];
    return `<section class="mw mw-dashboard"><div class="mw-home-hero"><div><p>2037 情境模拟</p><h1>我的微生态</h1><p>当前模式 · <strong>${mode}</strong></p><a class="button primary" href="#microbes">进入微生态协商工作区</a></div></div><div class="mw-sensors">
      ${entries.map(([label,text])=>`<article><strong>${label}</strong><p>${text}</p></article>`).join('')}
      </div>${a?`<div class="mw-home-resources mw-panel"><h3>资源分配</h3>${resourceBar(a)}<p>协商进度 ${Object.keys(s.decisions).length} / ${requests(s.mode).length}</p></div>`:''}</section>`;
  }
  return {mount,summary,dashboard,completed:()=>runStage(get())===5};
})();
