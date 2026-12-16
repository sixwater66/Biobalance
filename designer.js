const mountDesigner = (() => {
const designPath = new URL('./design.json', document.currentScript.src);
const storageKey = 'biobalance-design-v1';
const blocks = '.page-head, .hero, .card, .strip, .section-head, .chart';
const copy = '[data-design-text], h1, h2, .hero-copy p, .page-head p, .card p, .metric-name, summary, .button, button';
const dimensions = {
  width: [32, 2400], height: [20, 2400], padding: [0, 160],
  marginTop: [0, 160], borderRadius: [0, 100], fontSize: [9, 96]
};
const colors = ['color', 'backgroundColor'];
const layerActions = {
  'layer-top': ['移到顶层', (_, count) => count - 1],
  'layer-up': ['向上移动一层', index => index + 1],
  'layer-down': ['向下移动一层', index => index - 1],
  'layer-bottom': ['移到底层', () => 0]
};
const componentTypes = { card: '信息卡片', text: '文本块', divider: '分隔线' };
const componentKey = /^[a-z]+:component:[a-z0-9-]{1,64}$/;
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
    if (typeof item.image === 'string' && item.image.length < 1800000 &&
        /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(item.image)) patch.image = item.image;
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
  </div><fieldset disabled><div class="designer-fields">
    <label>文字 <input type="color" data-property="color"></label>
    <label>底色 <input type="color" data-property="backgroundColor"></label>
    <label>字号 <input type="number" data-property="fontSize" min="9" max="96"></label>
    <label>内边距 <input type="number" data-property="padding" min="0" max="160"></label>
    <label>上间距 <input type="number" data-property="marginTop" min="0" max="160"></label>
    <label>圆角 <input type="number" data-property="borderRadius" min="0" max="100"></label>
    <label class="button upload">背景图片<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="背景图片"></label>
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
  const pageEntry = key => key.startsWith(route + ':');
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

  function registerTarget(element, key, label, component) {
    const isBlock = element === main || element.matches(blocks) || element.classList.contains('design-component');
    const nodes = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE);
    const textNode = !isBlock && nodes.length === 1 ? nodes[0] : null;
    element.dataset.designKey = key;
    targets.set(key, { key, element, label, textNode, component, isBlock, originalText: textNode?.textContent,
      originalStyle: element.getAttribute('style'),
      removable: element !== main && element.matches('.card,.strip,.section-head,.chart') &&
        !element.matches(protectedControls) && !element.querySelector(protectedControls) });
  }
  function apply(target, patch = {}) {
    const { element, originalStyle, textNode, originalText } = target;
    element.classList.toggle('design-removed', target.removable && patch.removed === true);
    if (originalStyle === null) element.removeAttribute('style');
    else element.setAttribute('style', originalStyle);
    for (const property of Object.keys(dimensions)) {
      if (patch[property] !== undefined) element.style[property] = patch[property] + 'px';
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
    element.classList.toggle('design-image', Boolean(patch.image));
    if (patch.image) {
      element.style.backgroundImage = `url("${patch.image}")`;
      element.style.backgroundSize = patch.fill ?? 'cover';
    }
    if (target.isBlock && element !== main && patch.layer !== undefined) {
      if (getComputedStyle(element).position === 'static') element.style.position = 'relative';
      element.style.zIndex = String(patch.layer + 1);
    }
    if (textNode && editing?.target !== target) textNode.textContent = patch.text ?? originalText;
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
    if (!target || target.element === main) return [];
    if (target.textNode) return [target];
    return [...targets.values()].filter(item => item.textNode && target.element.contains(item.element) &&
      !item.element.closest('.design-removed'));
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
    textTargets.forEach(({ textNode, element }, index) => {
      const row = document.createElement('label');
      const name = element.matches('h1,h2') ? '标题' : element.matches('button,a') ? '按钮文字' : '正文';
      row.append(name + (textTargets.length > 1 ? ' ' + (index + 1) : ''));
      const input = document.createElement('textarea');
      input.rows = 2;
      input.maxLength = element.matches('h1,h2') ? 200 : 2000;
      input.value = textNode.textContent;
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
      if (input.value !== target.textNode.textContent) writeText(next, target, input.value);
    });
    textDialog.close();
    commit(next, '组件文字已更新。');
  });

  function position() {
    const target = selected();
    if (!active || !target) { outline.hidden = true; return; }
    const rect = target.element.getBoundingClientRect();
    outline.hidden = !rect.width || !rect.height;
    Object.assign(outline.style, { left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px' });
  }

  function refresh(message) {
    const design = active ? draft : saved;
    syncComponents(design);
    for (const [key, target] of targets) apply(target, design[key]);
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
          property === 'fill' ? 'cover' : Number.parseFloat(computed[property]) || 0);
      }
    }
    status.textContent = message ?? (selected() ? `已选中：${selected().label}${dirty ? ' · 有未保存修改' : ''}` :
      '点击页面元素选择，双击编辑文字，拖动边框手柄调整尺寸。');
    position();
  }

  function render(page) {
    if (page !== route) selection = '';
    route = page;
    targets = new Map();
    componentSignature = null;
    const occurrences = new Map();
    // Keys come from original template content. Design edits never change event handlers or matching keys.
    for (const element of [main, ...main.querySelectorAll(`${blocks}, ${copy}`)]) {
      if (element.closest('.timeline')) continue;
      const label = element === main ? '页面背景' : (element.querySelector('h1,h2,.metric-name')?.textContent ??
        element.querySelector('title')?.textContent ?? element.getAttribute('aria-label') ?? element.textContent.trim()).slice(0, 90);
      const identity = element.matches('.hero,.page-head') ? element.className :
        element.matches('.hero-copy h2,.hero-copy p') ? 'hero-copy:' + element.tagName :
        element === main ? 'page' : element.tagName + ':' + label;
      const count = (occurrences.get(identity) ?? 0) + 1;
      occurrences.set(identity, count);
      const key = `${page}:${identity}:${count}`;
      registerTarget(element, key, label);
    }
    main.append(componentContainer);
    refresh();
  }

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
  main.addEventListener('click', event => {
    if (!active || event.target.closest('.view-nav a')) return;
    event.stopImmediatePropagation();
    if (editing && editing.span.contains(event.target)) return;
    event.preventDefault();
    selection = event.target.closest('[data-design-key]')?.dataset.designKey ?? '';
    refresh();
  }, true);
  main.addEventListener('dblclick', event => {
    if (!active || editing || !selected()?.textNode) return;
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
    if (!edge || !selected() || event.button !== 0) return;
    event.preventDefault();
    const rect = selected().element.getBoundingClientRect();
    drag = { edge, key: selection, target: selected(), x: event.clientX, y: event.clientY,
      width: rect.width, height: rect.height, patch: { ...draft[selection] } };
    event.target.setPointerCapture(event.pointerId);
  });
  outline.addEventListener('pointermove', event => {
    if (!drag) return;
    const { edge, x, y, width, height, target, patch } = drag;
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
  return { render };
}

})();
