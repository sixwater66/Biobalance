const bioBalanceBlueprint = (() => {
const stages = {
  idle: ['待机','等待有效授权或新请求','查看已有记录','用户授权并进入服务'],
  monitor: ['监测','读取授权范围内的模拟数据','查看状态、提出请求','收到请求后开始分析'],
  analysis: ['分析','检查样本完整性、目标范围和风险标记','查看分析结果','进入条件确认或异常处理'],
  conditions: ['条件确认','展示工作原料、局部环境及生态负担','确认、降低目标、维持现状或申请复核','用户作出选择'],
  intervention: ['干预','模拟执行本轮已确认的操作','查看进度、暂停或报告不适','本轮完成后评估'],
  evaluation: ['效果评估','查看三类模拟反馈：工程菌、原有菌群和身体反应','查看趋势，记录稳定或异常','稳定回到监测，异常进入暂停'],
  paused: ['暂停','阻止新增模拟指令并保留原因','查看原因、补充监测或申请复核','数据补齐后重分析，或进入专业复核'],
  review: ['专业复核','模拟专业人员评估异常与适用条件','记录继续、降低、维持或停止的意见','满足条件且重新授权后恢复监测，或停止回待机']
};
const branches = {
  missing: ['监测数据不足','当前部分数据尚未获得。请补充监测后重新分析。','暂停新增调节。','必要时复核补充数据。'],
  range: ['目标超出预设范围','本次请求超出当前模拟范围。可降低档位后重新评估。','拒绝越界请求。','评估预设范围和适用条件。'],
  risk: ['生态负担偏高','模拟反馈提示原有菌群可能承受额外负担。','暂缓新增干预。','评估生态风险与后续方案。'],
  discomfort: ['已报告身体不适','本轮新增调节已停止。请查看执行记录和专业帮助。','保留当前执行记录，停止新增模拟指令。','评估不适和后续照护需求。'],
  pause: ['调节已暂停','你可以回看执行记录或申请专业复核。','停止新增模拟指令。','必要时评估是否适合恢复。'],
  revoke: ['必要授权已撤回','相关指标已隐藏。恢复流程需要专业复核和重新授权。','停止新增模拟指令。','确认恢复条件与所需授权。'],
  exit: ['已退出服务','你仍可查看本机记录和后续照护说明。','撤回授权并停止后续模拟指令。','评估后续照护安排。']
};
const transitions = {
  enter: ['idle','monitor','有效授权并进入服务'],
  request: ['monitor','analysis','收到档位请求'],
  valid: ['analysis','conditions','数据充分且目标范围符合'],
  range: ['analysis','analysis','目标超出范围，拒绝越界请求'],
  missing: ['monitor analysis conditions','paused','数据不足，暂停新增调节'],
  risk: ['analysis conditions evaluation','paused','发现生态风险，暂停新增调节'],
  lower: ['analysis conditions paused','analysis','降低目标后重新分析'],
  keep: ['analysis conditions paused','monitor','维持原方案'],
  confirm: ['conditions','intervention','条件满足且完成二次确认'],
  complete: ['intervention','evaluation','本轮模拟任务完成'],
  stable: ['evaluation','monitor','模拟反馈稳定'],
  discomfort: ['monitor analysis conditions intervention evaluation','paused','报告身体不适'],
  pause: ['monitor analysis conditions intervention evaluation','paused','用户暂停调节'],
  'refill-monitor': ['paused','monitor','补充数据后恢复监测'],
  refill: ['paused','analysis','补充模拟监测数据'],
  review: ['analysis conditions paused','review','申请专业复核'],
  resume: ['review','monitor','模拟复核允许恢复，用户重新授权'],
  stop: ['review','idle','模拟复核不允许继续'],
  revoke: ['monitor analysis conditions intervention evaluation review','paused','撤回必要授权，停止新增调节'],
  exit: ['idle monitor analysis conditions intervention evaluation paused review','idle','用户退出，撤回授权并停止新增调节']
};

const statePages = {
  idle: 'home', monitor: 'home', analysis: 'goals', conditions: 'conditions',
  intervention: 'execution', evaluation: 'history', paused: 'exception', review: 'exception'
};

const activeEvents = ['request', 'lower', 'analyze', 'confirm', 'complete', 'stable', 'keep'];
const reviewEvents = ['allow', 'review-lower', 'review-keep'];
const reviewApproved = '允许恢复监测，等待用户重新授权。';

for (const [event, reason] of [
  ['allow', '复核允许恢复，等待用户重新授权'],
  ['review-lower', '复核建议降低目标'],
  ['review-keep', '复核建议维持现状']
]) {
  transitions[event] = ['review', 'review', reason];
}

function canTrigger(stage, event) {
  return Object.hasOwn(transitions, event) && transitions[event][0].split(' ').includes(stage);
}

function resolveTransition(state, event, input = {}) {
  if (state.exited || ['valid','range'].includes(event)) return null;
  const current = state.stage;
  if (!(event === 'analyze' ? current === 'analysis' : canTrigger(current, event))) return null;
  const authorized = state.access.metrics && state.access.ecosystem;
  if (event === 'enter' && (!input.authorizationConfirmed || state.reviewStopped)) return null;
  if (event === 'resume' && (!input.authorizationConfirmed || state.reviewOutcome !== reviewApproved)) return null;
  if (activeEvents.includes(event) && !authorized) return 'revoke';
  if (event === 'request' || event === 'lower') {
    if (!Number.isInteger(input.mode) || input.mode < 0 || input.mode > 2) return null;
    if (event === 'lower' && (state.pending === null || input.mode >= state.pending)) return null;
  }
  if (event === 'confirm' && (!input.conditionsAccepted || !input.executionConfirmed ||
      state.pending === null || state.pending >= 2)) return null;
  if (event === 'analyze' || event === 'confirm') {
    if (state.riskDetected) return 'risk';
    if (state.dataValid === false || state.pending === null) return 'missing';
  }
  if (event === 'confirm' && state.reason) return null;
  if (event === 'analyze') return state.pending >= 2 ? 'range' : 'valid';
  return event;
}

function transitionActor(event) {
  if (reviewEvents.includes(event) || event === 'stop') return '专业人员（模拟）';
  if (['valid','range','missing','risk'].includes(event)) return '系统（模拟）';
  return '用户';
}

return { stages, branches, transitions, statePages, canTrigger, resolveTransition, transitionActor, reviewApproved };
})();
