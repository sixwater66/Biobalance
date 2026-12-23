const { stages, branches, transitions, statePages, canTrigger, resolveTransition, transitionActor, reviewApproved } = bioBalanceBlueprint;
const icons = {
  leaf: '<path d="M20 4C11 3 5 6 5 13a6 6 0 0 0 6 6c7 0 10-7 9-15ZM3 21l11-11"/>',
  home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="9" cy="18" r="2" fill="currentColor"/>',
  chart: '<path d="M3 3v18h18M6 15l4-5 4 2 6-6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z M8 12l3 3 5-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01"/>',
  heart: '<path d="M20.8 5.6c-2.3-2.5-6.4-2-8.8 1-2.4-3-6.5-3.5-8.8-1C-.4 9.5 4 15 12 21c8-6 12.4-11.5 8.8-15.4Z"/>',
  pulse: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const routes = {
  home: ['首页', 'home'], portrait: ['肠道生态画像', 'leaf'], microbes: ['微生态协商', 'pulse'], goals: ['目标设置', 'target'], conditions: ['条件反馈', 'sliders'],
  execution: ['执行过程', 'pulse'], history: ['效果记录', 'chart'],
  archive: ['生态档案', 'leaf'], exception: ['异常处理', 'help'], privacy: ['数据与隐私', 'shield']
};
const levels = [
  ['基础维持', '延续当前观察节奏，关注指标的持续变化。', 'leaf'],
  ['温和调节', '请求温和的模拟调节，先查看当前条件。', 'pulse'],
  ['增强探索', '探索更高的模拟档位，当前超出预设范围，可申请模拟专业复核。', 'target']
];
const scopes = [['metrics', '身体指标', '用于状态仪表板与趋势回顾'], ['ecosystem', '微生态示例', '用于展示模拟菌群状态与条件'], ['review', '专业评估摘要', '允许向演示中的专业人员共享评估摘要']];
const initial = {
  active: 0, pending: null, stage: 'idle', reason: '', reviewOutcome: '', access: { metrics: false, ecosystem: false, review: false },
  events: []
};
let state = structuredClone(initial);
let period = 7;
let series = 'metabolism';
let toastTimer;
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
document.querySelector('#brand-icon').innerHTML = icon('leaf');
const link = (route, label, style = 'secondary') => `<a class="button ${style}" href="#${route}">${label}${icon('arrow')}</a>`;
const button = (action, label, style = '') => `<button class="${style}" type="button" data-action="${action}">${label}</button>`;
const head = (title, desc, extra = '') => `<div class="page-head"><div><h1>${title}</h1><p>${desc}</p></div>${extra}</div>`;
const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;
const tag = (label, style = '') => `<span class="tag ${style}">${label}</span>`;
const muted = label => `<p class="muted">${label}</p>`;
const activeLevel = () => levels[state.active][0];
const ended = () => state.exited === true;
const stageName = () => stages[state.stage][0];
const authorized = () => state.access.metrics && state.access.ecosystem;
const from = event => canTrigger(state.stage, event);
function transition(event, input = {}, apply = () => {}) {
  const action = resolveTransition(state, event, input);
  if (!action) return;
  const origin = state.stage;
  const [, next, reason] = transitions[action];
  if (action === event || event === 'analyze') apply(action);
  if (action === 'missing') state.dataValid = false;
  if (action === 'risk') state.riskDetected = true;
  if (['enter','refill','refill-monitor','resume'].includes(action)) state.dataValid = true;
  if (['lower','keep','enter','resume'].includes(action)) state.riskDetected = false;
  if (action === 'revoke' || action === 'exit') {
    revoke();
    if (origin === 'intervention') updateReceipt('已停止新增模拟指令');
  }
  if (Object.hasOwn(branches, action)) state.branch = { key: action, origin };
  else if (action === 'review') state.branch ??= { key: 'review', origin };
  else if (next !== origin || action === 'lower') state.branch = null;
  const eventName = {
    confirm: '用户接受条件并确认执行', valid: '完成样本分析', range: '检测到模式超出范围',
    missing: '检测到监测数据不足', risk: '检测到生态风险', resume: '用户重新授权'
  }[action] ?? (Number.isInteger(input.mode) ? reason + ' · ' + levels[input.mode][0] : reason);
  record(stages[origin][0] + ' → ' + stages[next][0] + ' · ' + reason, '调节', {
    origin, event: eventName, next, actor: transitionActor(action), reason, action, mode: input.mode
  });
  state.stage = next;
  if (action === 'exit') state.exited = true;
  save(reason, action === 'exit' ? 'exception' : statePages[next]);
  return action;
}
function notice(message) {
  const element = document.querySelector('#notice');
  element.textContent = message;
  designer.scan(element);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.textContent = ''; }, 3500);
}
function record(label, type, decision) {
  state.events.unshift({ label, type, decision, time: new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Shanghai' }).format(new Date()) });
}
function save(message, route) {
  exhibitionSession.update({ managementState: state });
  if (route && location.hash !== '#' + route) location.hash = route;
  else render();
  if (message) notice(message);
}
function metric(symbol, name, value, unit, caption, badge, style = '') {
  return `<section class="card"><div class="metric-top"><span class="symbol ${style}">${icon(symbol)}</span>${tag(badge, style === 'amber' ? 'amber' : '')}</div><div class="metric-name">${name}</div><div class="value">${value}<small>${unit}</small></div>${muted(caption)}</section>`;
}
const accessMessage = key => `<div class="strip">当前授权范围未包含${key}。可在「数据与隐私」管理授权。</div>`;
const colors = ['#748950', '#cd8b49'];
function chart(kind, days) {
  const data = kind === 'metabolism' ? [[54,59,57,66,64,72,75],[43,48,46,54,58,57,65]] : [[69,71,73,70,75,76,78],[55,57,59,57,60,61,63]];
  const names = kind === 'metabolism' ? ['代谢活跃度', '能量利用趋势'] : ['菌群稳定度', '菌群多样性'];
  const count = days === 7 ? 7 : days === 30 ? 6 : 5;
  const values = data.map((line, index) => count === 7 ? line : Array.from({ length: count }, (_, i) => i === count - 1 ? line.at(-1) : line[0] - (count - i) * (index + 2) + (i % 2) * 4));
  const points = line => line.map((v, i) => [42 + i * 536 / (count - 1), 148 - (v - 20) * 1.65]);
  return `<svg class="chart" viewBox="0 0 594 182" role="img" aria-label="近${days}天${names.join('与')}示例趋势">${[20,40,60,80,100].map(v => {
    const y = 148 - (v - 20) * 1.65;
    return `<path d="M42 ${y}H578" stroke="#e9ebdf"/><text x="3" y="${y + 4}">${v}</text>`;
  }).join('')}${values.map((line, i) => {
    const p = points(line);
    return `<polyline points="${p.map(point => point.join(',')).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.5" stroke-linejoin="round"/>${p.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fffefb" stroke="${colors[i]}" stroke-width="2"/>`).join('')}`;
  }).join('')}${values[0].map((_, i) => {
    const date = new Date(Date.UTC(2037, 4, 24 - Math.round((days - 1) * (count - i - 1) / (count - 1))));
    return `<text x="${42 + i * 536 / (count - 1)}" y="172" text-anchor="middle">${date.getUTCMonth()+1}/${date.getUTCDate()}</text>`;
  }).join('')}</svg><div class="legend">${names.map((name, i) => `<span><i style="background:${colors[i]}"></i>${name}</span>`).join('')}</div>`;
}
function ecosystem() {
  return card('原有菌群生态', state.access.ecosystem ? `<div class="eco"><div class="ring" aria-label="生态状态稳定"><span>稳定</span></div><ul><li><span>核心菌群</span><b>48%</b></li><li><span>协同菌群</span><b>30%</b></li><li><span>其他菌群</span><b>22%</b></li></ul></div>${muted('概念场景中的菌群比例与生态概况。')}` : accessMessage('微生态示例'));
}
function subnav(route, current, views) {
  return `<nav class="view-nav" aria-label="页面标签">${views.map(([key, label], index) =>
    `<a href="#${route}${index ? '/' + key : ''}" ${current === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}
function home(view) {
  const current = ['metrics', 'trends'].includes(view) ? view : 'overview';
  const intro = head('状态仪表板', '查看身体指标、菌群生态与当前调节进度。') +
    subnav('home', current, [['overview','总览'],['metrics','状态指标'],['trends','趋势与来源']]);
  const sample = `<span class="timestamp">${icon('clock')}样本更新时间 · 2037/05/24 09:00</span>`;
  if (current === 'trends') return intro + `
    ${sample}
    <div class="two chart-card">${card('近 7 天代谢趋势', state.access.metrics ? chart('metabolism',7) : accessMessage('身体指标'))}${ecosystem()}</div>
    <div class="strip">数据来源 · 2037 虚构场景样本，包括概念胶囊读数、身体反馈和模拟菌群观察。</div>`;
  if (current === 'metrics') return intro + `
    <div class="section-head"><h2>身体指标与运行状态</h2><span class="muted" data-design-text>2037 场景样本</span></div>
    <div class="metrics">${state.access.metrics ? metric('pulse','代谢活跃度','75','/ 100','相较样本首日上升 21 点','趋势上升') + metric('heart','消化状态','平稳','','来自模拟日常反馈','观察中','blue') : metric('pulse','身体关键指标','未授权','','在隐私页管理访问范围','已隐藏')}
    ${metric('leaf','工程菌运行状态', state.access.ecosystem ? (state.stage === 'intervention' ? '模拟运行' : '待机') : '未授权','', '2037 场景中的运行状态', state.access.ecosystem ? '概念模拟' : '已隐藏')}
    ${metric('sliders','当前调节档位', ended() ? '已退出' : activeLevel(),'','可在目标设置中重新选择',stageName(),'amber')}</div>`;
  return intro + `
    <section class="hero"><img class="hero-image" src="microbiome.webp" alt=""><div class="hero-copy">${tag('●  '+stageName())}
      <h2>${ended() ? '模拟服务已退出' : '你的微生态概览'}</h2><p>${ended() ? '历史记录仍可在本机查看。' : '当前档位为'+activeLevel()+'。可以查看调节条件，或提出新的档位请求。'}</p>
      <div class="actions">${state.stage === 'idle' && !ended() && !state.reviewStopped ? button('enter','授权并开始监测','primary') :
        state.stage === 'monitor' ? link('goals','设置调节目标','primary') + button('discomfort','报告身体不适') :
        ended() || state.reviewStopped ? link('history','查看效果记录') : continueLink()}</div></div></section>
    <div class="chart-card">${link('portrait','探索肠道生态画像')}</div>
    ${state.reviewStopped ? '<div class="strip">专业复核已结束，本轮停止在待机状态。</div>' : ''}
    ${state.stage === 'monitor' ? '<details class="strip scenario"><summary>体验监测数据不足</summary>' + button('missing','模拟数据不足') + '</details>' : ''}
    `;
}
function continueLink() {
  const route = ended() ? 'exception' : statePages[state.stage];
  return link(route, '继续 · ' + routes[route][0], 'primary');
}
function waiting(title, description) {
  return head(title, description) + card('当前状态 · ' + stageName(), muted(stages[state.stage][1]) + continueLink());
}
function branchNotice(showSupport = true) {
  const branch = state.branch ?? (state.stage === 'paused' ? { key: state.reason === '数据不足' ? 'missing' : 'pause' } : null);
  const details = branches[branch?.key];
  if (!details) return '';
  const [title, message, system, professional] = details;
  const path = branch.origin ? `${stages[branch.origin][0]} → ${branch.key === 'exit' ? '待机' : branch.key === 'range' ? '分析' : '暂停'}` : stageName();
  return `<section class="card incident"><div class="split"><h2>${title}</h2>${tag(path,'amber')}</div>
    <p>${message}</p>${showSupport ? `<dl class="incident-details"><dt>系统处理</dt><dd>${system}</dd><dt>专业支持</dt><dd>${professional}</dd></dl>` : ''}</section>`;
}
const canRenegotiate = () => state.stage === 'paused' && state.branch?.key === 'risk' &&
  state.branch.origin === 'conditions' && state.pending !== null && authorized();
function goalForm() {
  const lowering = state.stage !== 'monitor';
  const selected = lowering ? Math.max(0, state.pending - 1) : state.active;
  return `<form id="goal-form"><div class="three options">${levels.map(([name, desc, symbol], index) => `<label class="card"><div class="split"><span class="symbol">${icon(symbol)}</span><input type="radio" name="level" value="${index}" ${selected === index ? 'checked' : ''} ${lowering && index >= state.pending ? 'disabled' : ''} aria-label="${name}"></div><h2>${name}</h2>${muted(desc)}</label>`).join('')}</div>
    <div class="actions goal-actions"><button class="primary" type="button" data-goal-result="analyze">${lowering ? '降低目标并重新分析' : '提交模式请求'} ${icon('arrow')}</button></div>
    <details class="scenario"><summary>体验其他分析结果</summary><div class="actions">
      <button type="button" data-goal-result="missing">模拟数据不足</button>
      <button type="button" data-goal-result="risk">模拟生态负担偏高</button>
    </div></details></form>`;
}
function goals(view) {
  const title = '目标设置';
  if (ended() || (!['monitor','analysis','conditions'].includes(state.stage) && !canRenegotiate())) return waiting(title,'设置本轮模拟调节目标。');
  const range = state.stage === 'analysis' && state.branch?.key === 'range';
  const form = state.stage === 'monitor' || range || ((state.stage === 'conditions' || canRenegotiate()) && state.pending > 0);
  const guide = view === 'guide';
  const intro = head(title,'选择代谢模式并查看分析结果。实际热量消耗无法预先确定。', tag('分析')) +
    subnav('goals', guide ? 'guide' : 'request', [['request','本轮请求'],['guide','模式说明']]);
  if (guide) return intro + `<div class="stack">${levels.map(([name, description]) =>
    card(name, muted(description))).join('')}</div>`;
  return intro + `<div class="stack">
    ${range || canRenegotiate() ? branchNotice() : ''}
    ${form ? goalForm() : ''}
    ${range ? card('可选处理', `<div class="actions">${button('keep','维持原方案')}${button('review','申请专业复核')}</div><details class="scenario"><summary>查看预设范围</summary>${muted('本轮预设范围为基础维持或温和调节。')}</details>`) : ''}
    ${state.stage === 'analysis' && !range ? card('分析本轮请求', muted('请求 · ' + (levels[state.pending]?.[0] ?? '待补充')) +
      `<div class="actions">${button('analyze','查看分析结果','primary')}</div>
      <details class="scenario"><summary>体验其他分析结果</summary><div class="actions">${button('missing','模拟数据不足')}${button('risk','模拟生态负担偏高')}</div></details>`) : ''}
    </div>`;
}
function conditions(view) {
  if (state.stage !== 'conditions') return waiting('条件反馈','协商本轮模拟调节条件。');
  const feedback = [
    ['ingredients','工作原料','输入完整','模拟样本已具备本轮分析所需的记录。','leaf'],
    ['environment','局部环境','近期平稳','近期模拟环境读数处于本轮观察范围。','pulse'],
    ['impact','生态负担','可继续观察','示例菌群稳定度为 78 / 100。','shield']
  ];
  const detail = feedback.find(([key]) => key === view);
  const intro = head('条件反馈','查看分析结果，选择如何继续。',tag('条件确认')) +
    subnav('conditions', detail?.[0] ?? 'overview', [['overview','总览'], ...feedback.map(([key, name]) => [key, name])]);
  if (detail) {
    const [key, name, value, description, symbol] = detail;
    return intro + card(name, `<div class="metric-top"><span class="symbol">${icon(symbol)}</span>${tag(value)}</div>${muted(description)}
      ${key === 'impact' ? `<details class="scenario"><summary>体验生态负担偏高</summary>${button('risk','模拟生态负担偏高')}</details>` : ''}`);
  }
  return intro + `<div class="stack">
    ${card('待确认 · ' + levels[state.pending][0], muted('模拟样本已完成三项条件分析。') +
      `<ul class="detail-list">${feedback.map(([key,name,value]) =>
        `<li><a href="#conditions/${key}"><span>${name}</span><span>${tag(value)}${icon('arrow')}</span></a></li>`).join('')}</ul>` +
      `<div class="actions">${button('confirm','接受条件','primary')}${state.pending > 0 ? link('goals','降低目标') : ''}${button('keep','维持原方案')}${button('review','申请专业复核')}</div>`)}
    </div>`;
}
function execution(view) {
  const running = state.stage === 'intervention';
  const current = view === 'receipt' ? 'receipt' : 'overview';
  const intro = head('执行过程','查看本轮模拟调节。',tag(running ? '干预' : stageName())) +
    subnav('execution', current, [['overview','执行概览'],['receipt','执行回执']]);
  if (current === 'receipt') return intro + (state.receipt ?
    card('执行回执', muted('仅记录模拟指令的处理情况。') + tag(state.receipt.status) + muted('状态更新时间 · ' + state.receipt.time)) :
    card('暂无执行回执',muted('确认条件后，本轮的回执会显示在这里。')));
  return intro + `<div class="stack">
    ${state.receipt ? card('模拟指令', muted('已确认档位 · ' + levels[state.receipt.level][0]) + muted('执行范围 · 本轮网页情境演示')) :
      card('等待调节',muted('确认条件后可查看模拟指令。'))}
    ${running ? `<div class="actions">${button('complete','完成本轮，查看效果','primary')}${button('pause','暂停调节')}${button('discomfort','报告身体不适','danger')}</div>` : continueLink()}</div>`;
}
function timeline(events, empty) {
  return events.length ? `<ul class="timeline">${events.map(event => `<li><time>${event.time}</time>${event.label}</li>`).join('')}</ul>` : muted(empty);
}
const segment = (name, items, selected) => `<div class="segment">${items.map(([value,label]) => `<button type="button" data-${name}="${value}" aria-pressed="${value === selected}">${label}</button>`).join('')}</div>`;
function decisionLog() {
  const decisions = state.events.filter(event => event.decision);
  if (!decisions.length) return muted('开始体验后，这里会记录每一次状态切换。');
  return `<ol class="timeline decisions">${decisions.map(({time, decision}) => `<li>
    <strong>${stages[decision.origin][0]} → ${stages[decision.next][0]}</strong>
    <time>${time}</time><dl class="incident-details">
      <dt>触发事件</dt><dd>${decision.event}</dd><dt>触发主体</dt><dd>${decision.actor}</dd>
      <dt>变更原因</dt><dd>${decision.reason}</dd></dl></li>`).join('')}</ol>`;
}
function historyView(view) {
  const current = ['trends','decisions'].includes(view) ? view : 'overview';
  const intro = head('效果记录','回顾本轮观察和模拟调节记录。',state.stage === 'evaluation' ? tag('效果评估') : '') +
    subnav('history', current, [['overview','本轮概览'],['trends','观察趋势'],['decisions','决策记录']]);
  if (current === 'decisions') return intro + `<div class="stack">
    ${card('共生决策记录', decisionLog())}
    <details class="card"><summary>执行与观察时间线</summary>${timeline(state.events.filter(event => event.type === '调节'), '暂无调节记录。')}</details></div>`;
  if (current === 'trends') {
    const allowed = series === 'metabolism' ? state.access.metrics : state.access.ecosystem;
    return intro + `<section class="card"><div class="split">${segment('series',[['metabolism','身体与代谢趋势'],['ecosystem','菌群变化']],series)}${segment('period',[[7,'近 7 天'],[30,'近 30 天'],[90,'近 3 个月']],period)}</div>
      ${allowed ? chart(series,period) : accessMessage(series === 'metabolism' ? '身体指标' : '微生态示例')}</section>`;
  }
  return intro + `<div class="stack">
    ${card('实际效果', muted('本次没有实测结果。趋势图使用 2037 情境样本。') + link('history/trends','查看模拟趋势'))}
    ${state.stage === 'evaluation' ? card('本轮模拟反馈', `<div class="actions">${button('stable','状态稳定，返回监测','primary')}${button('risk','模拟发现生态异常')}${button('discomfort','报告身体不适')}</div>`) : ''}</div>`;
}
function privacy(view) {
  const current = ['records','service','negotiation'].includes(view) ? view : 'permissions';
  const intro = head('数据与隐私管理','管理授权范围、授权记录和服务状态。') +
    subnav('privacy', current, [['permissions','数据授权'],['records','授权记录'],['negotiation','协商记录'],['service','服务管理']]);
  if (current === 'negotiation') return intro + exhibitionArchive.negotiationView(state) + link('microbes','返回微生态工作区');
  if (current === 'records') return intro + card('授权记录',timeline(state.events.filter(event => event.type === '授权'),'暂无授权记录。'));
  if (current === 'service') return intro + card('服务管理', muted('当前服务状态 · ' + stageName()) + (ended() ? '' :
    `<div class="actions">${from('pause') ? button('pause','暂停调节') : ''}${button('exit','退出服务','danger')}</div>`));
  return intro + `<div class="stack">${card('数据授权范围', scopes.map(([key,name,desc]) => `<label class="split list-row"><span><strong>${name}</strong><br><span class="muted">${desc}</span></span><input type="checkbox" class="switch" data-scope="${key}" aria-label="${name}" ${state.access[key] ? 'checked' : ''} ${ended() ? 'disabled' : ''}></label>`).join('') + (ended() ? '' : button('revoke','撤回全部授权','danger')))}
    <details class="card"><summary>数据共享对象</summary>${muted(state.access.review ? '已授权故事中的专业人员查看评估摘要。演示数据保存在当前浏览器。' : '当前限本机演示查看。专业评估摘要共享未启用。')}</details></div>`;
}
function exception(view) {
  if (!['paused','review'].includes(state.stage) && !ended()) return waiting('当前流程','异常处理会在触发相应情况后开放。');
  const outcome = state.reviewOutcome;
  const refill = (state.branch?.key === 'missing' || state.reason === '数据不足') && authorized();
  const options = ended() ? link('history','查看保留记录') :
    state.stage === 'review' ? (outcome === reviewApproved
      ? button('resume','重新授权并恢复监测','primary')
      : button('allow','模拟复核允许恢复','primary') + button('review-lower','建议降低目标') + button('review-keep','建议维持现状')) + button('stop','不允许继续') :
    (refill ? button('refill',state.pending === null ? '补充数据并恢复监测' : '补充监测并重新分析','primary') : '') +
      (canRenegotiate() && state.pending > 0 ? link('goals','降低目标，重新协商') : '') +
      (refill || canRenegotiate() ? button('keep','维持原方案') : '') + button('review','申请专业复核', refill ? '' : 'primary');
  const details = view === 'details';
  const intro = head('异常处理','查看当前原因和后续选项。',tag(stageName(),'amber')) +
    subnav('exception', details ? 'details' : 'actions', [['actions','处理进度'],['details','原因与支持']]);
  if (details) return intro + `<div class="stack">${branchNotice() || card('专业复核', muted('复核用于检查当前条件与后续选项。'))}
    <div class="strip">暂停只阻止新增模拟指令。授权状态、模拟调节和体内生物状态各自独立。${ended() || state.branch?.key === 'discomfort' ? ' 现实中如有不适，请联系医疗专业人员。' : ''}</div></div>`;
  return intro +
    `<div class="stack">${branchNotice(false)}
    ${state.stage === 'review' ? card('模拟复核意见', muted(outcome || '已进入专业复核。下方操作用于体验不同复核结果。')) : ''}
    ${card(ended() ? '后续照护' : '下一步', `<div class="actions">${options}${state.receipt ? link('execution/receipt','查看执行回执') : ''}</div>`)}
    </div>`;
}
const designer = mountDesigner(main);
const portrait = mountPortrait(main, render);
const microbeDesk = microbeWorkspace.mount(main, render);
const views = { home: () => microbeWorkspace.dashboard(), microbes: microbeDesk.view, goals, conditions, execution, history: historyView, exception, privacy, portrait: portrait.view, archive: view => exhibitionArchive.view(view, state) };
function render() {
  exhibitionArchive.remember(state);
  const [hash, view] = location.hash.slice(1).split('/');
  const shared = hash === 'archive' && location.hash.startsWith('#archive/');
  if (!portrait.isComplete() && hash !== 'portrait' && !shared) {
    const entry = !hash && exhibitionSession.current ? '#portrait/welcome' : '#portrait';
    location.replace(location.pathname + location.search + entry);
    return;
  }
  const aliases = { finish: 'archive', help: 'exception', blueprint: statePages[state.stage] };
  const route = Object.hasOwn(routes, hash) ? hash : (Object.hasOwn(aliases, hash) ? aliases[hash] : 'home');
  document.querySelector('.brand').href = portrait.isComplete() ? '#home' : '#portrait/welcome';
  document.querySelector('#crumb').textContent = routes[route][0];
  document.querySelector('#nav').innerHTML = Object.entries(routes).filter(([key]) => {
    if (!portrait.isComplete()) return key === 'portrait';
    if (['goals','conditions','execution','history'].includes(key)) return false;
    return key !== 'exception' || ['paused','review'].includes(state.stage) || ended();
  }).map(([key,[name,symbol]]) => `<a href="#${key}" ${route === key ? 'aria-current="page"' : ''}>${icon(symbol)}${name}</a>`).join('');
  main.innerHTML = views[route](shared ? location.hash.slice('#archive/'.length) : view);
  main.toggleAttribute('data-personal-output-locked', !shared && !exhibitionArchive.simulationCompleted(state));
  designer.render(route, shared ? 'shared' : view);
  if (route === 'microbes') microbeDesk.tick();
  if(route==='archive' && view?.startsWith('saved-')) requestAnimationFrame(()=>main.querySelector('.archive-heading')?.scrollIntoView({block:'start'}));
}
function revoke() {
  for (const [key] of scopes) state.access[key] = false;
  state.pending = null;
}
function pauseFor(action, reason) {
  if (!from(action)) return;
  transition(action, {}, () => {
    state.reason = reason;
    if (state.stage === 'intervention') updateReceipt('已暂停');
  });
}
function updateReceipt(status, level = state.active) {
  state.receipt = { level, status, time: new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Shanghai' }).format(new Date()) };
}
const actions = {
  enter() {
    if (state.reviewStopped) return;
    if (!from('enter')) return;
    ask('授权并开始监测？','允许在本机使用身体指标和微生态示例。你可以随时在数据与隐私页面撤回授权。', () => {
      transition('enter', { authorizationConfirmed: true }, () => {
        state.access.metrics = state.access.ecosystem = true;
        state.reason = '';
        record('开启身体指标和微生态示例授权','授权');
      });
    });
  },
  analyze() {
    transition('analyze', {}, action => {
      state.reason = action === 'range' ? '目标超出预设范围，请降低目标或申请复核。' : '';
    });
  },
  missing() { pauseFor('missing','数据不足'); },
  risk() { pauseFor('risk','生态风险偏高，请申请专业复核。'); },
  discomfort() { pauseFor('discomfort','已记录身体不适，请使用专业帮助入口。'); },
  refill() {
    if ((state.branch?.key !== 'missing' && state.reason !== '数据不足') || !authorized() || !from('refill')) return;
    transition(state.pending === null ? 'refill-monitor' : 'refill', {}, () => { state.reason = ''; });
  },
  confirm() {
    if (!from('confirm') || state.pending === null || state.pending >= 2) return;
    ask('确认开始本轮模拟调节？','已接受本轮条件。再次确认将授权模拟光电胶囊执行本轮指令，并生成执行回执。', () => {
      transition('confirm', { conditionsAccepted: true, executionConfirmed: true }, () => {
        state.active = state.pending;
        state.pending = null;
        updateReceipt('已接收，模拟执行中');
      });
    }, () => {
      record('取消本轮模拟执行确认','调节', {
        origin: state.stage, next: state.stage, event: '取消本轮模拟执行确认',
        actor: '用户', reason: '保持条件确认，未生成模拟指令', action: 'decline'
      });
      save();
    });
  },
  keep() {
    if (state.stage === 'paused' && state.branch?.key !== 'missing' && state.reason !== '数据不足' && !canRenegotiate()) return;
    transition('keep', {}, () => {
      state.pending = null;
      state.reason = '';
    });
  },
  complete() {
    if (transition('complete', {}, () => updateReceipt('模拟执行完成')) === 'complete' && exhibitionSession.current?.physicalExperience) {
      exhibitionSession.update({physicalExperience:{...exhibitionSession.current.physicalExperience,negotiationCompleted:true}});
    }
  },
  stable() { transition('stable'); },
  pause() { pauseFor('pause','用户暂停调节'); },
  review() {
    transition('review', {}, () => { state.reviewOutcome = ''; });
  },
  allow() {
    transition('allow', {}, () => { state.reviewOutcome = reviewApproved; });
  },
  'review-lower'() {
    transition('review-lower', {}, () => { state.reviewOutcome = '建议降低目标。复核可允许恢复监测，再提交较低档位。'; });
  },
  'review-keep'() {
    transition('review-keep', {}, () => { state.reviewOutcome = '建议维持现状，继续等待复核决定。'; });
  },
  resume() {
    if (!from('resume') || state.reviewOutcome !== reviewApproved) return;
    ask('重新授权并恢复监测？','同意重新授权本机演示使用身体指标和微生态示例。恢复后从监测开始，新的调节需重新提出请求。', () => {
      transition('resume', { authorizationConfirmed: true }, () => {
        state.access.metrics = state.access.ecosystem = true;
        state.pending = null;
        state.reason = '';
        state.reviewOutcome = '已重新授权，恢复监测。';
        record('复核后重新授权身体指标和微生态示例','授权');
      });
    });
  },
  stop() {
    transition('stop', {}, () => {
      state.pending = null;
      state.reason = '复核决定停止继续调节。本次演示流程已关闭。';
      state.reviewOutcome = '不允许继续调节，已回到待机。';
      state.reviewStopped = true;
    });
  },
  revoke() {
    ask('撤回全部授权？','撤回后将隐藏相关指标、取消待确认请求并暂停新增模拟调节。', () => {
      revoke();
      record('撤回全部数据授权','授权');
      if (from('revoke')) pauseFor('revoke','必要数据授权已撤回。');
      else save('已撤回授权');
    });
  },
  exit() {
    ask('退出模拟服务？','将撤回数据授权并停止新增模拟指令。历史与授权记录仍可在本机查看。', () => {
      transition('exit', {}, () => {
        state.reason = '用户主动退出。';
        record('退出服务并撤回全部授权','授权');
      });
    });
  }
};
let dismissDialog;
function ask(title, description, confirm, dismiss) {
  dismissDialog = dismiss;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.setAttribute('aria-describedby', 'dialog-description');
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2><p id="dialog-description">${description}</p><div class="actions"><button type="button" data-dismiss autofocus>取消</button><button type="button" class="primary" data-confirm>确认</button></div>`;
  dialog.querySelector('[data-dismiss]').addEventListener('click', cancelDialog);
  dialog.querySelector('[data-confirm]').addEventListener('click', () => {
    dismissDialog = undefined;
    dialog.close();
    confirm();
  });
  designer.scan(dialog);
  dialog.showModal();
}
function cancelDialog() {
  const dismiss = dismissDialog;
  dismissDialog = undefined;
  dialog.close();
  dismiss?.();
}
dialog.addEventListener('cancel', event => { event.preventDefault(); cancelDialog(); });
function isBackdrop(event) {
  if (event.target !== dialog) return false;
  const bounds = dialog.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom;
}
let pointerStartedOnBackdrop = false;
dialog.addEventListener('pointerdown', event => {
  pointerStartedOnBackdrop = isBackdrop(event);
});
dialog.addEventListener('click', event => {
  if (pointerStartedOnBackdrop && isBackdrop(event)) cancelDialog();
  pointerStartedOnBackdrop = false;
});
function submitGoal(form, result) {
  if (ended()) return;
  const selected = new FormData(form).get('level');
  if (selected === null) return notice('请先选择代谢模式。');
  const target = Number(selected);
  const canLower = state.stage === 'conditions' || state.branch?.key === 'range' || canRenegotiate();
  const action = from('request') ? 'request' : canLower && target < state.pending ? 'lower' : null;
  if (!action) return notice('请选择比当前请求更低的档位。');
  const applied = transition(action, { mode: target }, () => {
    state.pending = target;
    state.reason = '';
  });
  if (applied === action) actions[result]();
}
main.addEventListener('submit', event => {
  if (event.target.id !== 'goal-form') return;
  event.preventDefault();
  submitGoal(event.target, 'analyze');
});
main.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control) return;
  if (control.dataset.goalResult) return submitGoal(control.form, control.dataset.goalResult);
  if (control.dataset.series) { series = control.dataset.series; render(); main.querySelector(`[data-series="${series}"]`).focus(); }
  if (control.dataset.period) { period = Number(control.dataset.period); render(); main.querySelector(`[data-period="${period}"]`).focus(); }
  if (control.dataset.action && !ended()) actions[control.dataset.action]();
});
main.addEventListener('change', event => {
  const { scope } = event.target.dataset;
  if (!scope || ended()) return;
  state.access[scope] = event.target.checked;
  const name = scopes.find(([key]) => key === scope)[1];
  record((state.access[scope] ? '开启' : '撤回') + name + '授权','授权');
  if (!state.access[scope] && scope !== 'review') {
    state.pending = null;
    if (from('revoke')) return pauseFor('revoke','必要数据授权已撤回。');
  }
  save('授权范围已更新');
  main.querySelector(`[data-scope="${scope}"]`).focus();
});
function resetExperience() {
  if (exhibitionSession.busy) { notice('请等当前导出或打印结束后再结束体验。'); return; }
  dismissDialog = undefined;
  if (dialog.open) dialog.close();
  dialog.replaceChildren();
  clearTimeout(toastTimer);
  document.querySelector('#notice').textContent = '';
  exhibitionArchive.remember(state);
  exhibitionArchive.clear();
  exhibitionSession.clear();
  state = structuredClone(initial);
  period = 7;
  series = 'metabolism';
  portrait.restore();
  window.history.replaceState(null, '', '#portrait');
  render();
  window.scrollTo(0, 0);
}
const confirmReset = restart => ask(restart ? '重新开始体验？' : '结束体验并清除数据？',
  '结束体验后，本次问答将被清除。已完成的纪念档案保留在本机最近十份列表中。请保存或打印自己的档案二维码。',
  () => resetExperience());
main.addEventListener('exhibition-restart', () => confirmReset(true));
main.addEventListener('click', event => {
  const action = event.target.closest('[data-experience]')?.dataset.experience;
  if (action === 'end') { exhibitionSession.finish(); confirmReset(false); }
  if (action === 'restart') {
    if (exhibitionSession.current) confirmReset(true);
    else resetExperience();
  }
});
async function restoreExperience() {
  await exhibitionSession.restore();
  exhibitionSession.bind(() => resetExperience());
  state = exhibitionSession.current?.managementState ?? structuredClone(initial);
  portrait.restore();
  render();
}
restoreExperience().then(() => {
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0,0); });
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
