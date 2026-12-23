const mountDesigner = (() => {
const designPath = new URL('./design.json', document.currentScript.src);
const storageKey = 'biobalance-design-v1';
const blocks = '.page-head, .hero, .card, .strip, .section-head, .chart';
const legacyCopy = '[data-design-text], h1, h2, .hero-copy p, .page-head p, .card p, .metric-name, summary, .button, button';
const dimensions = {
  shadowStrength: [0, 40], shadowBlur: [0, 40], shadowDistance: [0, 16], width: [32, 2400], height: [20, 2400], padding: [0, 160],
  left: [-2400, 2400], top: [-2400, 2400], marginTop: [0, 160], borderRadius: [0, 100], fontSize: [9, 96]
};
const colors = ['color', 'backgroundColor', 'borderColor'];
const layerActions = {
  'layer-top': ['移到顶层', (_, count) => count - 1],
  'layer-up': ['向上移动一层', index => index + 1],
  'layer-down': ['向下移动一层', index => index - 1],
  'layer-bottom': ['移到底层', () => 0]
};
const componentTypes = { card: '信息卡片', text: '文本块', divider: '分隔线' };
const componentKey = /^[a-z]+:component:[a-z0-9-]{1,64}$/;
const appSections = ['.sidebar', 'header', 'footer', '#dialog', '#notice'];
const nonVisual = 'defs, clipPath, mask, pattern, linearGradient, radialGradient, title, desc, script, style, template';
const protectedControls = 'button, a, input, select, textarea, form, summary, details';

function componentElement(component) {
  const { type, title, body } = component;
  const element = document.createElement(type === 'divider' ? 'hr' : 'section');
  element.className = 'design-component' + (type === 'card' ? ' card' : '');
  if (type === 'card') {
    const heading = document.createElement('h2');
    heading.append(document.createTextNode(title));
    element.append(heading);
  }
  if (type !== 'divider') {
    const paragraph = document.createElement('p');
    paragraph.append(document.createTextNode(body));
    element.append(paragraph);
  }
  return element;
}

function cleanDesign(raw) {
  const result = Object.create(null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [key, item] of Object.entries(raw).slice(0, 1000)) {
    if (key.length > 450 || !item || typeof item !== 'object') continue;
    const patch = {};
    if (componentKey.test(key)) {
      if (!item.component || !Object.hasOwn(componentTypes, item.component.type)) continue;
      const { type, title, body } = item.component;
      patch.component = { type, title: typeof title === 'string' ? title.slice(0, 200) : '',
        body: typeof body === 'string' ? body.slice(0, 2000) : '' };
    } else if (item.removed === true) patch.removed = true;
    if (Number.isInteger(item.layer) && item.layer >= 0 && item.layer < 1000) patch.layer = item.layer;
    for (const [property, [min, max]] of Object.entries(dimensions)) {
      if (Number.isFinite(item[property]) && item[property] >= min && item[property] <= max) patch[property] = item[property];
    }
    for (const property of colors) {
      if (/^#[0-9a-f]{6}$/i.test(item[property])) patch[property] = item[property];
    }
    if (typeof item.text === 'string') patch.text = item.text.slice(0, 2000);
    for (const field of ['placeholder','alt']) {
      if (typeof item[field] === 'string') patch[field] = item[field].slice(0, 2000);
    }
    if (Array.isArray(item.textParts)) {
      patch.textParts = item.textParts.slice(0, 32).map(part => typeof part === 'string' ? part.slice(0, 2000) : null);
    }
    if (typeof item.image === 'string' && item.image.length < 1800000 &&
        /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(item.image)) patch.image = item.image;
    if (['solid','transparent'].includes(item.borderMode)) patch.borderMode = item.borderMode;
    if (['flat','raised','inset'].includes(item.shadowType)) patch.shadowType = item.shadowType;
    if (['cover', 'contain'].includes(item.fill)) patch.fill = item.fill;
    if (Object.keys(patch).length) result[key] = patch;
  }
  return result;
}

function localDesign() {
  try { const raw = localStorage.getItem(storageKey); return raw === null ? null : cleanDesign(JSON.parse(raw)); }
  catch { return null; }
}

function hexColor(value) {
  const channels = value.match(/[\d.]+/g);
  if (!channels || channels.slice(3)[0] === '0') return '#ffffff';
  return '#' + channels.slice(0, 3).map(channel => Number(channel).toString(16).padStart(2, '0')).join('');
}

return function mountDesigner(main) {
  const userButton = document.querySelector('#user-mode');
  const devButton = document.querySelector('#developer-mode');
  const toolbar = document.createElement('section');
  toolbar.className = 'designer';
  toolbar.hidden = true;
  toolbar.setAttribute('aria-label', '设计工具栏');
  toolbar.innerHTML = `<div class="designer-row"><strong>页面设计</strong><div class="designer-actions">
    <label class="component-picker">组件类型 <select aria-label="组件类型"><option value="card">信息卡片</option><option value="text">文本块</option><option value="divider">分隔线</option></select></label>
    <button type="button" data-command="add-component">新增组件</button>
    <button type="button" data-command="delete-component">删除所选组件</button>
    <button type="button" data-command="source">组件源码</button>
    <button type="button" data-command="undo" title="Ctrl+Z">撤销</button>
    <button type="button" data-command="redo" title="Ctrl+Shift+Z">重做</button>
    <button type="button" data-command="export">导出设计</button>
    <button type="button" class="primary" data-command="save">保存设计</button>
  </div></div><div class="designer-fields designer-layers" role="group" aria-label="组件文字和图层">
    <button type="button" data-command="edit-component-text">编辑组件文字</button>
    ${Object.entries(layerActions).map(([command, [label]]) => `<button type="button" data-command="${command}">${label}</button>`).join('')}
    <span data-layer-status></span>
    <button type="button" data-command="interact" aria-pressed="false">操作页面</button>
    <label>选取元素 <select data-design-picker aria-label="选取元素"></select></label>
  </div><fieldset disabled><div class="designer-fields">
    <label>文字 <input type="color" data-property="color"></label>
    <label>底色 <input type="color" data-property="backgroundColor"></label>
    <label>凹凸效果 <select data-property="shadowType"><option value="flat">平面</option><option value="raised">凸起</option><option value="inset">凹陷</option></select></label>
    <label>阴影强度 % <input type="number" data-property="shadowStrength" min="0" max="40"></label>
    <label>模糊 px <input type="number" data-property="shadowBlur" min="0" max="40"></label>
    <label>距离 px <input type="number" data-property="shadowDistance" min="0" max="16"></label>
    <label>边框颜色 <input type="color" data-property="borderColor"></label>
    <label>边框显示 <select data-property="borderMode"><option value="solid">显示颜色</option><option value="transparent">透明／无色</option></select></label>
    <label>字号 <input type="number" data-property="fontSize" min="9" max="96"></label>
    <label>内边距 <input type="number" data-property="padding" min="0" max="160"></label>
    <label>上间距 <input type="number" data-property="marginTop" min="0" max="160"></label>
    <label>圆角 <input type="number" data-property="borderRadius" min="0" max="100"></label>
    <label class="button upload"><span data-image-label>背景图片</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="背景图片"></label>
    <label>填充 <select data-property="fill"><option value="cover">铺满</option><option value="contain">完整显示</option></select></label>
    <button type="button" data-command="clear-image">移除背景图</button>
    <button type="button" data-command="reset">还原所选</button>
  </div></fieldset><div class="designer-status" role="status"></div>`;
  main.before(toolbar);
  const source = document.createElement('dialog');
  source.className = 'component-source';
  source.setAttribute('aria-labelledby', 'component-source-title');
  source.innerHTML = `<h2 id="component-source-title">组件源码</h2>
    <p>编辑当前页面的设计 JSON。新增组件使用当前页前缀和唯一 ID。删除自定义组件时，移除对应条目。</p>
    <p class="muted" data-source-example></p>
    <textarea aria-label="设计 JSON" spellcheck="false" rows="12"></textarea>
    <p role="status" data-source-error></p>
    <div class="actions"><button type="button" data-source-cancel>取消</button><button type="button" class="primary" data-source-apply>应用源码</button></div>`;
  document.body.append(source);
  const textDialog = document.createElement('dialog');
  textDialog.className = 'component-source';
  textDialog.setAttribute('aria-labelledby', 'component-text-title');
  textDialog.innerHTML = `<h2 id="component-text-title">编辑组件文字</h2>
    <div class="designer-text-fields"></div>
    <div class="actions"><button type="button" data-text-cancel>取消</button><button type="button" class="primary" data-text-apply>应用文字</button></div>`;
  document.body.append(textDialog);
  const textFields = textDialog.querySelector('.designer-text-fields');
  let textTargets = [];
  const sourceInput = source.querySelector('textarea');
  const sourceError = source.querySelector('[data-source-error]');
  const status = toolbar.querySelector('.designer-status');
  const outline = document.createElement('div');
  outline.className = 'design-outline';
  outline.hidden = true;
  outline.innerHTML = ['nw','n','ne','e','se','s','sw','w'].map(edge =>
    `<button type="button" data-edge="${edge}" aria-label="${edge} 调整尺寸" tabindex="-1"></button>`).join('');
  document.body.append(outline);

  let saved = localDesign() ?? cleanDesign(null);
  let draft = saved;
  let active = false;
  let interacting = false;
  let route = '';
  let selection = '';
  let targets = new Map();
  let componentSignature;
  const componentContainer = document.createElement('div');
  componentContainer.className = 'design-components';
  let undo = [];
  let redo = [];
  let editing = null;
  let drag = null;
  let shared = false;
  let credential = '';
  let dirty = false;

  const selected = () => targets.get(selection);
  const removable = target => target?.removable || Boolean(target?.component);
  const pageEntry = key => key.startsWith(route + ':') || key.startsWith('global:');
  function syncComponents(design) {
    const entries = Object.entries(design).filter(([key, patch]) => pageEntry(key) && patch.component);
    const signature = JSON.stringify(entries.map(([key, patch]) => [key, patch.component]));
    if (signature === componentSignature) return;
    componentSignature = signature;
    for (const [key, target] of targets) if (target.component) targets.delete(key);
    componentContainer.replaceChildren();
    for (const [key, patch] of entries) {
      const element = componentElement(patch.component);
      componentContainer.append(element);
      registerTarget(element, key, patch.component.title || componentTypes[patch.component.type], key);
      for (const node of element.querySelectorAll('h2,p')) {
        registerTarget(node, key + ':' + node.tagName.toLowerCase(), node.textContent, key);
      }
    }
  }

  function registerTarget(element, key, label, component, previous) {
    const isBlock = element === main || element.matches(`${blocks}, section, article, nav, aside, header, footer, fieldset, figure, dialog, img, svg, video`) ||
      element.classList.contains('design-component');
    const nodes = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE &&
      (node.textContent.trim() || component && !isBlock));
    const textNode = nodes.length === 1 ? nodes[0] : null;
    const attributes = {};
    if (element.matches('input:not([type=radio],[type=checkbox],[type=range]),textarea')) attributes.placeholder = element.getAttribute('placeholder');
    if (element.matches('img')) attributes.alt = element.getAttribute('alt');
    element.dataset.designKey = key;
    targets.set(key, { key, element, label, textNode, component, isBlock, originalText: textNode?.textContent,
      nodes, originalParts: nodes.map(node => node.textContent), attributes, originalSource: element.getAttribute('src'),
      originalStyle: previous ? previous.originalStyle : element.getAttribute('style'),
      removable: element !== main && element.matches('.card,.strip,.section-head,.chart') &&
        !element.matches(protectedControls) && !element.querySelector(protectedControls) });
  }
  function apply(target, patch = {}) {
    const { element, originalStyle, nodes, originalParts, attributes, originalSource } = target;
    element.classList.toggle('design-removed', target.removable && patch.removed === true);
    if (originalStyle === null) element.removeAttribute('style');
    else element.setAttribute('style', originalStyle);
    for (const property of Object.keys(dimensions)) {
      if (patch[property] !== undefined) element.style[property] = patch[property] + 'px';
    }
    if (patch.left !== undefined || patch.top !== undefined) {
      element.style.position = 'relative';
    }
    if (patch.backgroundColor) element.style.backgroundImage = 'none';
    if (patch.shadowType || ['shadowStrength','shadowBlur','shadowDistance'].some(key => patch[key] !== undefined)) {
      const mode = patch.shadowType ?? 'raised';
      const opacity = (patch.shadowStrength ?? 12) / 100;
      const blur = patch.shadowBlur ?? 8;
      const distance = patch.shadowDistance ?? 3;
      const inset = mode === 'inset' ? 'inset ' : '';
      element.style.boxShadow = mode === 'flat' ? 'none' :
        inset + distance+'px '+distance+'px '+blur+'px rgba(75,92,65,'+opacity+'), '+
        inset + -distance+'px '+ -distance+'px '+blur+'px rgba(255,255,255,'+Math.min(.8,opacity*3)+')';
    }
    if (patch.width !== undefined) {
      element.style.maxWidth = '100%';
      element.style.boxSizing = 'border-box';
      if (getComputedStyle(element).display === 'inline') element.style.display = 'inline-block';
    }
    if (patch.height !== undefined) {
      element.style.minHeight = '0';
      if (getComputedStyle(element).display === 'inline') element.style.display = 'inline-block';
      if (!element.matches('.chart')) {
        element.style.height = '';
        element.style.minHeight = patch.height + 'px';
      }
    }
    for (const property of colors) {
      if (patch[property]) element.style[property] = patch[property];
    }
    if (patch.borderMode !== undefined || patch.borderColor !== undefined) {
      const current = getComputedStyle(element);
      if (current.borderTopStyle === 'none' || parseFloat(current.borderTopWidth) === 0) {
        element.style.borderStyle = 'solid';
        element.style.borderWidth = '1px';
      }
      if (patch.borderMode === 'transparent') element.style.borderColor = 'transparent';
    }
    if (element instanceof SVGElement && patch.color) {
      const paint = element.getAttribute('stroke') === 'currentColor' || element.getAttribute('fill') === 'none' ? 'stroke' : 'fill';
      element.style[paint] = patch.color;
    }
    const image = element instanceof HTMLImageElement;
    element.classList.toggle('design-image', Boolean(patch.image && !image));
    if (image) {
      const source = patch.image ?? originalSource;
      if (source !== element.getAttribute('src')) {
        if (source === null) element.removeAttribute('src');
        else element.setAttribute('src', source);
      }
      if (patch.fill) element.style.objectFit = patch.fill;
    } else if (patch.image) {
      element.style.backgroundImage = `url("${patch.image}")`;
      element.style.backgroundSize = patch.fill ?? 'cover';
    }
    if (target.isBlock && element !== main && patch.layer !== undefined) {
      if (getComputedStyle(element).position === 'static') element.style.position = 'relative';
      element.style.zIndex = String(patch.layer + 1);
    }
    if (editing?.target !== target) {
      nodes.forEach((node, index) => {
        const value = (nodes.length === 1 ? patch.text : patch.textParts?.[index]) ?? originalParts[index];
        if (node.textContent !== value) node.textContent = value;
      });
    }
    for (const [name, original] of Object.entries(attributes)) {
      const value = patch[name] ?? original;
      if (value === null) element.removeAttribute(name);
      else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
    }
  }

  function owningBlock(element) {
    for (let node = element; node && node !== main; node = node.parentElement) {
      const target = targets.get(node.dataset.designKey);
      if (target?.isBlock) return target;
    }
    return null;
  }

  function selectionLayers() {
    if (!selected()) return { siblings: [], index: -1 };
    const block = owningBlock(selected().element);
    if (!block) return { siblings: [], index: -1 };
    const group = owningBlock(block.element.parentElement);
    const siblings = [...targets.values()].filter(target => target.isBlock && target.element !== main &&
      !target.element.closest('.design-removed') && owningBlock(target.element.parentElement) === group);
    siblings.sort((a, b) => (draft[a.key]?.layer ?? -1) - (draft[b.key]?.layer ?? -1));
    return { siblings, index: siblings.indexOf(block) };
  }

  function moveLayer(command) {
    const { siblings, index } = selectionLayers();
    if (index < 0) return;
    const [label, destination] = layerActions[command];
    const nextIndex = destination(index, siblings.length);
    if (nextIndex < 0 || nextIndex >= siblings.length || nextIndex === index) return;
    const [block] = siblings.splice(index, 1);
    siblings.splice(nextIndex, 0, block);
    const next = { ...draft };
    siblings.forEach(({ key }, layer) => { next[key] = { ...next[key], layer }; });
    commit(next, label + '：' + block.label);
  }

  function editableText() {
    const target = selected();
    if (!target) return [];
    const ownEntries = textEntries(target);
    if (ownEntries.length) return ownEntries;
    return [...targets.values()].filter(item => target.element.contains(item.element) &&
      !item.element.closest('.design-removed')).flatMap(textEntries);
  }

  function textEntries(target) {
    const { element, nodes, attributes } = target;
    const label = element.matches('h1,h2,h3,h4,h5,h6') ? '标题' : element.matches('button,a') ? '按钮或链接文字' : '正文';
    return [
      ...nodes.map((node, index) => ({ target, index, label, value: node.textContent })),
      ...Object.keys(attributes).map(attribute => ({ target, attribute, label: attribute === 'alt' ? '图片替代文字' : '输入提示',
        value: element.getAttribute(attribute) ?? '' }))
    ];
  }

  function writeEntry(next, entry, value) {
    const { target, index, attribute } = entry;
    if (!attribute && target.nodes.length === 1) return writeText(next, target, value);
    const patch = { ...next[target.key] };
    if (attribute) {
      if (value === (target.attributes[attribute] ?? '')) delete patch[attribute];
      else patch[attribute] = value.slice(0, 2000);
    } else {
      const parts = [...(patch.textParts ?? [])];
      parts[index] = value === target.originalParts[index] ? null : value.slice(0, 2000);
      if (parts.some(part => part != null)) patch.textParts = parts;
      else delete patch.textParts;
    }
    if (Object.keys(patch).length) next[target.key] = patch;
    else delete next[target.key];
  }

  function writeText(next, target, value) {
    const { key, component, element, originalText } = target;
    if (component && key !== component) {
      const field = element.matches('h2') ? 'title' : 'body';
      const original = next[component];
      if (!original?.component) return;
      next[component] = { ...original, component: { ...original.component, [field]: value.slice(0, field === 'title' ? 200 : 2000) } };
      if (next[key]?.text !== undefined) {
        const { text, ...patch } = next[key];
        if (Object.keys(patch).length) next[key] = patch;
        else delete next[key];
      }
      return;
    }
    const patch = { ...next[key] };
    if (value === originalText) delete patch.text;
    else patch.text = value.slice(0, 2000);
    if (Object.keys(patch).length) next[key] = patch;
    else delete next[key];
  }

  function openTextEditor() {
    textTargets = editableText();
    if (!textTargets.length) return;
    textFields.replaceChildren();
    textTargets.forEach(({ value, label, target: { element } }, index) => {
      const row = document.createElement('label');
      row.append(label + (textTargets.length > 1 ? ' ' + (index + 1) : ''));
      const input = document.createElement('textarea');
      input.rows = 2;
      input.maxLength = element.matches('h1,h2') ? 200 : 2000;
      input.value = value;
      row.append(input);
      textFields.append(row);
    });
    textDialog.showModal();
    textFields.querySelector('textarea').focus();
  }

  textDialog.querySelector('[data-text-cancel]').addEventListener('click', () => textDialog.close());
  textDialog.querySelector('[data-text-apply]').addEventListener('click', () => {
    const next = { ...draft };
    textFields.querySelectorAll('textarea').forEach((input, index) => {
      const target = textTargets[index];
      if (input.value !== target.value) writeEntry(next, target, input.value);
    });
    textDialog.close();
    commit(next, '组件文字已更新。');
  });

  function position() {
    const target = selected();
    if (!active || interacting || !target) { outline.hidden = true; return; }
    const rect = target.element.getBoundingClientRect();
    outline.hidden = !rect.width || !rect.height;
    Object.assign(outline.style, { left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px' });
  }

  function refresh(message) {
    const design = active ? draft : saved;
    syncComponents(design);
    for (const [key, target] of targets) {
      if (design[key] || target.hasDesign) apply(target, design[key]);
      target.hasDesign = Boolean(design[key]);
    }
    toolbar.querySelector('[data-image-label]').textContent = selected()?.element.matches('img') ? '替换图片' : '背景图片';
    toolbar.querySelector('[data-command=edit-component-text]').disabled = !editableText().length;
    const { siblings, index } = selectionLayers();
    for (const [command, [, destination]] of Object.entries(layerActions)) {
      const nextIndex = destination(index, siblings.length);
      toolbar.querySelector(`[data-command=${command}]`).disabled =
        index < 0 || nextIndex < 0 || nextIndex >= siblings.length || nextIndex === index;
    }
    toolbar.querySelector('[data-layer-status]').textContent =
      index < 0 ? '' : `图层 ${index + 1} / ${siblings.length}（从底层计）`;
    toolbar.querySelector('[data-command=delete-component]').disabled = !removable(selected());
    toolbar.querySelector('[data-command=undo]').disabled = !undo.length;
    toolbar.querySelector('[data-command=redo]').disabled = !redo.length;
    toolbar.querySelector('fieldset').disabled = !selected();
    if (active && selected()) {
      const computed = getComputedStyle(selected().element);
      for (const input of toolbar.querySelectorAll('[data-property]')) {
        const property = input.dataset.property;
        input.value = draft[selection]?.[property] ?? (colors.includes(property) ? hexColor(computed[property]) :
          property === 'borderMode' ? 'solid' : property === 'shadowType' ? 'raised' : property === 'shadowStrength' ? 12 :
          property === 'shadowBlur' ? 8 : property === 'shadowDistance' ? 3 :
          property === 'fill' ? 'cover' : Number.parseFloat(computed[property]) || 0);
      }
    }
    status.textContent = message ?? (selected() ? `已选中：${selected().label}${dirty ? ' · 有未保存修改' : ''}` :
      '点击或从列表选取元素。按住 Alt 点击，或打开「操作页面」以使用原有控件。');
    if (active && !drag) updatePicker();
    position();
  }

  const picker = toolbar.querySelector('[data-design-picker]');
  let pageContext = '';

  function updatePicker() {
    const options = [new Option('点击页面，或从这里选择', '')];
    for (const [key, target] of targets) {
      const depth = key.split('/').length;
      options.push(new Option('　'.repeat(Math.min(4, depth - 1)) + target.label, key));
    }
    picker.replaceChildren(...options);
    picker.value = selection;
  }

  function stablePart(element) {
    const attributes = ['data-ecology-piece','data-ecology-transit','data-ecology-action','data-action','href','name','value'];
    const semantic = element.hasAttribute('data-archive-link') ? 'archive-link' : attributes.map(name => element.getAttribute(name)).filter(value => value !== null).join('|');
    const parent = element.parentElement;
    let occurrence = 1;
    if (parent) {
      for (const peer of parent.children) {
        if (peer === element) break;
        if (peer.localName === element.localName && attributes.every(name => peer.getAttribute(name) === element.getAttribute(name))) occurrence++;
      }
    }
    return element.localName + (semantic ? '-' + encodeURIComponent(semantic).slice(0, 64) : '') + '-' + occurrence;
  }

  function indexTree(element, path, legacy = new Map()) {
    if (element.matches(nonVisual) || element === componentContainer || element === toolbar) return;
    const existing = targets.get(element.dataset.designKey);
    const key = existing?.element === element ? existing.key : legacy.get(element)?.key ?? path;
    const updated = existing?.element === element && editing?.target !== existing &&
      (existing.nodes.some(node => node.parentNode !== element) || (!existing.nodes.length &&
        [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())));
    if (existing?.element !== element || updated) {
      const text = element.getAttribute('aria-label') || element.getAttribute('alt') ||
        [...element.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())?.textContent.trim();
      const label = legacy.get(element)?.label || text || element.localName + (element.id ? '#' + element.id : '');
      registerTarget(element, key, label.slice(0, 90), undefined, updated ? existing : undefined);
    }
    for (const child of element.children) {
      const scope = child.dataset.designScope;
      const context = element === main && pageContext !== ':' ? encodeURIComponent(pageContext) + '/' : '';
      indexTree(child, key + '/' + context + (scope ? scope + '/' : '') + stablePart(child), legacy);
    }
  }

  function render(page, view = '') {
    const context = view + ':' + (main.querySelector('[data-design-scope]')?.dataset.designScope ?? '');
    if (page !== route || context !== pageContext) selection = '';
    route = page;
    pageContext = context;
    const previous = targets;
    targets = new Map();
    for (const [key, target] of previous) {
      if (target.element.isConnected && (target.element === main || key.startsWith('global:'))) targets.set(key, target);
    }
    componentSignature = null;
    const occurrences = new Map();
    const legacy = new Map([[main, { key:page + ':page:1', label:'页面背景' }]]);
    for (const element of main.querySelectorAll(`${blocks}, ${legacyCopy}`)) {
      if (element.closest('.timeline')) continue;
      const label = (element.querySelector('h1,h2,.metric-name,title')?.textContent ??
        element.getAttribute('aria-label') ?? element.textContent.trim()).slice(0, 90);
      const identity = element.matches('.hero,.page-head') ? element.className :
        element.matches('.hero-copy h2,.hero-copy p') ? 'hero-copy:' + element.tagName : element.tagName + ':' + label;
      const count = (occurrences.get(identity) ?? 0) + 1;
      occurrences.set(identity, count);
      // Keep existing design keys outside the questionnaire.
      if (page !== 'portrait') legacy.set(element, { key:`${page}:${identity}:${count}`, label });
    }
    // The main element survives route changes. Restore its previous style before indexing the new page.
    const oldMain = previous.get(main.dataset.designKey);
    if (oldMain && oldMain.key !== page + ':page:1') apply(oldMain);
    if (oldMain && oldMain.key !== page + ':page:1') targets.delete(oldMain.key);
    indexTree(main, page + ':page:1', legacy);
    for (const selector of appSections) {
      const element = document.querySelector(selector);
      if (element) indexTree(element, 'global:' + selector);
    }
    main.append(componentContainer);
    refresh();
  }

  function scan(element) {
    const root = targets.get(element.dataset.designKey);
    if (!root) return;
    for (const [key, target] of targets) {
      if (!target.element.isConnected) targets.delete(key);
    }
    indexTree(element, root.key);
    refresh();
  }

  main.addEventListener('bio-design-content', event => scan(event.target));
  picker.addEventListener('change', () => {
    selection = picker.value;
    refresh();
    selected()?.element.scrollIntoView({ block:'nearest' });
  });

  function change(key, patch, message) {
    if (!key) return;
    const next = { ...draft };
    if (patch && Object.keys(patch).length) next[key] = patch;
    else delete next[key];
    commit(next, message);
  }

  function commit(next, message) {
    if (JSON.stringify(next) === JSON.stringify(draft)) { refresh(message); return; }
    undo.push(draft);
    redo = [];
    draft = next;
    dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    refresh(message);
  }

  function history(backward) {
    const source = backward ? undo : redo;
    const destination = backward ? redo : undo;
    if (!source.length) return;
    destination.push(draft);
    draft = source.pop();
    dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    refresh(backward ? '已撤销' : '已重做');
  }

  async function save() {
    const snapshot = draft;
    if (shared) {
      try {
        const send = () => fetch('./api/design', { method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...(credential ? { Authorization: 'Bearer ' + credential } : {}) },
          body: JSON.stringify(snapshot) });
        let response = await send();
        if (response.status === 401) {
          credential = window.prompt('输入此站点的设计发布密钥') ?? '';
          if (!credential) return refresh('已取消发布');
          response = await send();
        }
        if (!response.ok) throw new Error('publish failed');
        saved = snapshot;
        dirty = draft !== snapshot;
        refresh('设计已保存，其他用户刷新后即可使用。');
      } catch {
        refresh('发布失败，草稿仍可编辑或导出。');
      }
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(snapshot));
      saved = snapshot;
      dirty = draft !== snapshot;
      refresh('已保存到当前浏览器。可导出 design.json 并随站点发布。');
    } catch {
      refresh('当前浏览器无法保存。请导出 design.json 保留设计。');
    }
  }

  function setMode(next) {
    if (active === next) return;
    editing?.span.blur();
    active = next;
    interacting = false;
    toolbar.querySelector('[data-command=interact]').setAttribute('aria-pressed','false');
    selection = '';
    document.body.classList.toggle('designing', active);
    toolbar.hidden = !active;
    userButton.setAttribute('aria-pressed', String(!active));
    devButton.setAttribute('aria-pressed', String(active));
    refresh();
  }
  userButton.addEventListener('click', () => setMode(false));
  devButton.addEventListener('click', () => setMode(true));
  document.addEventListener('keydown', event => {
    if (event.target.closest('input, select, textarea, [contenteditable], dialog')) return;
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      setMode(!active);
    } else if (active && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      history(!event.shiftKey);
    } else if (active && event.key === 'Escape') {
      selection = '';
      refresh();
    }
  });
  document.addEventListener('click', event => {
    if (!active || interacting || event.altKey || event.target.closest('#user-mode,#developer-mode')) return;
    if (!event.target.closest(`#main,${appSections.join(',')}`)) return;
    event.stopImmediatePropagation();
    if (editing && editing.span.contains(event.target)) return;
    event.preventDefault();
    selection = event.target.closest('[data-design-key]')?.dataset.designKey ?? '';
    refresh();
    picker.value = selection;
  }, true);
  document.addEventListener('dblclick', event => {
    if (!active || interacting || event.altKey || editing || !selected()?.textNode ||
        event.target.closest('[data-design-key]') !== selected().element || selected().element instanceof SVGElement) return;
    const target = selected();
    const span = document.createElement('span');
    span.contentEditable = 'plaintext-only';
    span.textContent = target.textNode.textContent;
    target.textNode.replaceWith(span);
    editing = { target, span };
    let cancelled = false;
    span.addEventListener('blur', () => {
      span.replaceWith(target.textNode);
      editing = null;
      if (cancelled) refresh();
      else {
        const next = { ...draft };
        writeText(next, target, span.textContent.trim());
        commit(next);
      }
    }, { once: true });
    span.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === 'Escape') {
        cancelled = event.key === 'Escape';
        event.preventDefault();
        span.blur();
      }
    });
    span.focus();
    window.getSelection()?.selectAllChildren(span);
  });
  toolbar.addEventListener('change', async event => {
    const input = event.target;
    const key = selection;
    if (!key) return;
    if (input.type === 'file') {
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 1250000) {
        return refresh('请选择 1.25 MB 以内的 PNG、JPEG、WebP 或 GIF 图片。');
      }
      const reader = new FileReader();
      reader.onload = () => change(key, { ...draft[key], image: reader.result });
      reader.onerror = () => refresh('读取图片失败');
      reader.readAsDataURL(file);
    } else if (input.dataset.property) {
      const property = input.dataset.property;
      const patch = { ...draft[key] };
      if (input.value === '') delete patch[property];
      else if (input.type === 'number') {
        const [min, max] = dimensions[property];
        patch[property] = Math.min(max, Math.max(min, input.valueAsNumber));
      } else patch[property] = input.value;
      change(key, patch);
    }
  });
  toolbar.addEventListener('click', event => {
    const command = event.target.closest('[data-command]')?.dataset.command;
    if (command === 'interact') {
      interacting = !interacting;
      toolbar.querySelector('[data-command=interact]').setAttribute('aria-pressed', String(interacting));
      refresh(interacting ? '可操作导航、问卷和按钮。再次点击「操作页面」返回选取。' : '点击任意页面元素进行编辑。');
    }
    if (command === 'edit-component-text') openTextEditor();
    if (Object.hasOwn(layerActions, command)) moveLayer(command);
    if (command === 'add-component') {
      const type = toolbar.querySelector('.component-picker select').value;
      selection = route + ':component:' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
      change(selection, { component: { type, title: type === 'card' ? '新信息卡片' : '', body: '双击编辑文字' } }, '组件已添加到页面末尾。');
      selected()?.element.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    if (command === 'delete-component' && removable(selected())) {
      const component = selected().component;
      const key = selection;
      selection = '';
      if (component) {
        const next = Object.fromEntries(Object.entries(draft).filter(([id]) => id !== component && !id.startsWith(component + ':')));
        commit(next, '已删除组件，可撤销。');
      } else change(key, { ...draft[key], removed: true }, '已删除页面组件，可撤销。');
    }
    if (command === 'source') {
      sourceInput.value = JSON.stringify(Object.fromEntries(Object.entries(draft).filter(([key]) => pageEntry(key))), null, 2);
      source.querySelector('[data-source-example]').textContent = `例如 "${route}:component:notice": {"component":{"type":"card","title":"标题","body":"正文"}}`;
      sourceError.textContent = '';
      source.showModal();
      sourceInput.focus();
    }
    if (command === 'undo' || command === 'redo') history(command === 'undo');
    if (command === 'save') save();
    if (command === 'reset') {
      const component = draft[selection]?.component;
      change(selection, component ? { component } : null);
    }
    if (command === 'clear-image' && draft[selection]?.image) {
      const { image, ...patch } = draft[selection];
      change(selection, patch);
    }
    if (command === 'export') {
      const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'design.json';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });

  source.querySelector('[data-source-cancel]').addEventListener('click', () => source.close());
  source.querySelector('[data-source-apply]').addEventListener('click', () => {
    try {
      const entries = JSON.parse(sourceInput.value);
      if (!entries || typeof entries !== 'object' || Array.isArray(entries)) throw new Error('请输入 JSON 对象。');
      const clean = cleanDesign(entries);
      for (const [key, patch] of Object.entries(entries)) {
        if (!pageEntry(key)) throw new Error('只能修改当前页面的设计条目。');
        if (!clean[key]) throw new Error('无效的组件或样式条目：' + key);
        if (patch.removed && !targets.get(key)?.removable) throw new Error('该组件包含页面操作，无法删除：' + key);
      }
      const otherPages = Object.entries(draft).filter(([key]) => !pageEntry(key));
      commit({ ...Object.fromEntries(otherPages), ...clean }, '源码已应用到页面。');
      source.close();
    } catch (error) {
      sourceError.textContent = error instanceof SyntaxError ? 'JSON 格式有误，请检查引号、逗号和括号。' : error.message;
    }
  });

  outline.addEventListener('pointerdown', event => {
    const edge = event.target.dataset.edge;
    if (!selected() || event.button !== 0) return;
    event.preventDefault();
    const rect = selected().element.getBoundingClientRect();
    drag = { edge: edge || 'move', key: selection, target: selected(), x: event.clientX, y: event.clientY,
      width: rect.width, height: rect.height, patch: { ...draft[selection] } };
    event.target.setPointerCapture(event.pointerId);
  });
  outline.addEventListener('pointermove', event => {
    if (!drag) return;
    const { edge, x, y, width, height, target, patch } = drag;
    if (edge === 'move') {
      patch.left = Math.round((draft[drag.key]?.left ?? 0) + event.clientX - x);
      patch.top = Math.round((draft[drag.key]?.top ?? 0) + event.clientY - y);
    }
    if (edge.includes('w') || edge.includes('e')) {
      patch.width = Math.round(Math.min(2400, Math.max(32, width + (event.clientX - x) * (edge.includes('e') ? 1 : -1))));
    }
    if (edge.includes('n') || edge.includes('s')) {
      patch.height = Math.round(Math.min(2400, Math.max(20, height + (event.clientY - y) * (edge.includes('s') ? 1 : -1))));
    }
    apply(target, patch);
    position();
  });
  outline.addEventListener('pointerup', () => {
    if (!drag) return;
    const { key, patch } = drag;
    drag = null;
    change(key, patch);
  });
  outline.addEventListener('pointercancel', () => { drag = null; refresh(); });
  window.addEventListener('scroll', position, { passive: true });
  window.addEventListener('resize', position);

  if (location.protocol !== 'file:') fetch('./api/design', { cache: 'no-store' }).then(async response => {
    if (!response.ok) return null;
    const payload = await response.json();
    if (payload.version !== 1) return null;
    shared = payload.publishEnabled !== false;
    return payload.design;
  }).catch(() => null).then(async design => {
    if (design === null) {
      const response = await fetch(designPath, { cache: 'no-store' });
      design = response.ok ? await response.json() : {};
    }
    saved = (!shared && localDesign()) || cleanDesign(design);
    if (!dirty) draft = saved;
    refresh();
  }).catch(() => {});
  return { render, scan };
}

})();
