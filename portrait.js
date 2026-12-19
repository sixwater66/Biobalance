const mountPortrait = (() => {
  const { stages, foods, capsule, frequency, warningOptions } = ecologyData;
  const transitLabels = { slow: '偏慢', medium: '适中', fast: '偏快' };
  const transitCopy = {
    slow: '凝胶更硬，食玩移动幅度小，跟随缓慢。',
    medium: '食玩悬浮在袋中部，缓慢跟随指针。',
    fast: '食玩靠近袋底，快速跟随指针。'
  };
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const pages = stages.flatMap((stage, index) => {
    const count = Math.ceil(stage.fields.length / 3);
    return Array.from({ length: count }, (_, part) => ({
      ...stage, index, part, count, fields: stage.fields.slice(part * 3, part * 3 + 3)
    }));
  });
  const used = value => ['一个月内使用过','1–3 个月内使用过','正在使用'].includes(value);
  const foodById = Object.fromEntries([...foods, capsule].map(food => [food.id, food]));
  const missing = '未填写';

  function bmi(answers) {
    const { height, weight } = answers;
    if (!(height >= 40 && height <= 250 && weight >= 2 && weight <= 400)) return missing;
    return (weight / (height / 100) ** 2).toFixed(1);
  }

  function inferTransit(answers) {
    const stool = Number(answers.bristol?.[0]);
    const infrequent = ['每 2–3 天一次','每周少于 3 次'].includes(answers.bowel);
    const frequent = answers.bowel === '每天 3 次或以上';
    const effort = ['经常','几乎每天'].includes(answers.strain) || ['经常','几乎每天'].includes(answers.incomplete);
    if (!stool || !answers.bowel || (!answers.strain && !answers.incomplete)) return null;
    if ((stool >= 6 && (infrequent || effort)) || (stool <= 2 && frequent)) return null;
    if (stool <= 2 || infrequent || effort) return 'slow';
    if (stool >= 6 || frequent) return 'fast';
    return 'medium';
  }

  const button = (action, label, primary = false) =>
    `<button type="button" data-ecology-action="${action}" class="${primary ? 'primary' : ''}">${label}</button>`;
  const illustration = ids => `<div class="ecology-illustration" aria-hidden="true"><div>${ids.map(ecologyArt).join('')}</div></div>`;

  return function mountPortrait(main, refresh) {
    let answers = {};
    let pageIndex = 0;
    let screen = 'intro';
    let completed = false;
    let selected = null;
    let manual = null;
    let animationFrame;
    let pointer = { x: 0, y: 0 };
    let displacement = { x: 0, y: 0 };
    function restore() {
      const saved = exhibitionSession.current;
      answers = saved?.answers ?? {};
      pageIndex = saved?.surveyProgress?.pageIndex ?? 0;
      screen = saved?.surveyProgress?.screen ?? 'intro';
      completed = saved?.surveyProgress?.completed ?? false;
      selected = manual = null;
      pointer = displacement = { x: 0, y: 0 };
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    function persist() {
      exhibitionSession.update({ answers, surveyProgress: { pageIndex, screen, completed },
        ecologyProfile: completed ? { diet: foods.map(food => frequency.indexOf(answers['diet-' + food.id])),
          transit: inferTransit(answers) } : null });
    }

    const warnings = () => warningOptions.filter(option => answers.warning?.includes(option));
    const warningMarkup = () => warnings().length || answers.warning?.includes('不确定')
      ? '<p class="ecology-warning" role="alert">若出现便血、黑便、严重腹痛、持续呕吐或不明原因体重下降，请尽快就医。大量出血、剧烈疼痛或无法饮水时，请及时寻求急诊帮助。</p>'
      : '';
    const answer = key => escape(answers[key] ?? missing);

    function question(field) {
      const { key, label, type, options, food } = field;
      const value = answers[key];
      const legend = food ? `<span class="ecology-food-legend">${ecologyArt(food.id)}<span>${label}<small>代表食物：${food.representativeFoods}</small></span></span>` : label;
      if (options) {
        return `<fieldset class="ecology-question ${food ? 'diet-question' : ''}"><legend>${legend}</legend>
          <div class="ecology-choices ${field.vertical ? 'ecology-column' : ''}">${options.map(option => {
            const multi = type === 'multi';
            const checked = multi ? value?.includes(option) : value === option;
            return `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${key}" value="${option}" ${checked ? 'checked' : ''}><span>${option}</span></label>`;
          }).join('')}</div>${type !== 'multi' && value !== undefined ? `<button type="button" class="ecology-quiet" data-ecology-clear="${key}">清除回答</button>` : ''}</fieldset>`;
      }
      return `<div class="ecology-question"><label for="ecology-${key}">${label}</label>
        <input class="ecology-input" id="ecology-${key}" name="${key}" type="${type}" value="${escape(value ?? '')}"
          ${type === 'number' ? `min="${field.min}" max="${field.max}" step="${field.step}" inputmode="decimal"` : 'maxlength="100" autocomplete="off"'}></div>`;
    }

    function survey() {
      const page = pages[pageIndex];
      const sectionProgress = (page.index + (page.part + 1) / page.count) / stages.length * 100;
      return `<div class="ecology-meta">${button('back','‹ 返回')}<span>阶段 ${page.index + 1} / 5 · 本阶段 ${page.part + 1} / ${page.count}</span></div>
        <progress value="${sectionProgress}" max="100" aria-label="问卷进度"></progress>
        <div class="ecology-heading"><p class="ecology-kicker">ECOLOGY PROFILE</p><h1 tabindex="-1">${page.title}</h1><p>${page.subtitle}</p></div>
        ${page.index === 3 ? '<p class="ecology-note">不摄入、偶尔、每周数次、几乎每天分别对应 0、1、2、3 个食玩。未填写会单独标记。</p>' : ''}
        <form class="ecology-form">${page.fields.map(question).join('')}
          ${page.fields.some(field => field.key === 'height') ? `<p class="ecology-note"><strong>BMI · <output id="ecology-bmi">${bmi(answers)}</output></strong><br>仅用于描述宿主背景。</p>` : ''}
          ${page.fields.some(field => field.warning) ? `<div data-ecology-warning>${warningMarkup()}</div>` : ''}
          <p class="ecology-muted">可以跳过不清楚或不愿回答的问题。</p>
          <div class="ecology-actions">${button('back','上一步')}${button('forward',pageIndex === pages.length - 1 ? '生成生态画像' : '下一步',true)}</div>
        </form>`;
    }

    function intro() {
      return `<div class="ecology-heading"><p class="ecology-kicker">BIOBALANCE</p><h1 tabindex="-1">认识你体内的<br>另一个生态世界。</h1><p>每一次饮食和生活选择，都可能改变肠道微生物共享的资源与环境。</p></div>
        ${illustration(['greens','lemon','coffee','avocado','yogurt','salmon'])}
        <section class="ecology-intro-text"><h2>建立你的肠道生态画像</h2><p>回答五个阶段的问题。把饮食答案变成透明捏捏袋里的食玩，探索它们与微生物的关系。</p>
        <p class="ecology-muted">约 3–5 分钟 · 2037 未来情境模拟。问答保留在当前标签页，结束体验后清除。公开纪念档案只分享饮食构成和模拟协同摘要。</p></section>
        <div class="ecology-actions">${exhibitionSession.current ? button('resume','继续上次体验',true) + button('restart','重新开始') : button('start','开始新的生态体验 →',true)}</div>`;
    }

    function bag(mode) {
      const pieces = foods.flatMap(food => Array.from({ length: Math.max(0, frequency.indexOf(answers['diet-' + food.id])) },
        () => food.id));
      if (used(answers.antibiotic)) pieces.push(capsule.id);
      if (!pieces.includes(selected)) selected = pieces[0] ?? null;
      const bubbles = [[8,18],[20,68],[37,24],[51,75],[62,12],[71,54],[88,30],[92,78],[14,86],[42,47],[78,85]];
      return `<div class="ecology-bag" data-ecology-bag data-transit="${mode}" aria-label="透明捏捏袋">
          <div class="ecology-seal" aria-hidden="true"></div>
          <div class="ecology-gel" aria-hidden="true">${bubbles.map(([x,y], index) =>
            `<i style="--x:${x}%;--y:${y}%;--delay:${index * -.43}s"></i>`).join('')}</div>
          <div class="ecology-pieces">${pieces.map((id,index) => {
            const food = foodById[id];
            return `<button type="button" class="ecology-piece" data-ecology-piece="${id}" aria-pressed="${selected === id}"
                style="--tilt:${(index * 13 % 25) - 12}deg;--jitter:${(index * 17 % 15) - 7}px;--delay:${(index % 9) * -.37}s">
              <span class="ecology-piece-art">${ecologyArt(id)}</span><span>${food.name}</span><small>${food.category}</small></button>`;
          }).join('') || '<p class="ecology-empty">本次记录没有可放入袋中的食玩。</p>'}</div>
        </div>`;
    }

    function selectedInfo() {
      const food = foodById[selected];
      if (!food) return '<p class="ecology-muted">填写饮食频率或抗生素使用信息后，可探索对应模型。</p>';
      return `<section class="ecology-info" data-design-scope="food-${food.id}">
        <div class="ecology-info-title">${ecologyArt(food.id)}<div><h2>${food.name}</h2><p>${food.category}${food === capsule ? ' · ' + answer('antibiotic') : ' · ' + answer('diet-' + food.id)}</p></div></div>
        <dl><div><dt>主要相关成分</dt><dd>${food.components}</dd></div><div><dt>与肠道微生物的关系</dt><dd>${food.relation}</dd></div>
        <div><dt>潜在代谢影响</dt><dd>${food.effect}</dd></div></dl>
        ${food.examples ? `<details><summary>同类食物示例</summary><p>${food.examples}</p></details>` : ''}</section>`;
    }

    function background(inferred) {
      const recorded = foods.filter(food => frequency.includes(answers['diet-' + food.id]));
      const eaten = recorded.filter(food => answers['diet-' + food.id] !== frequency[0]);
      const show = value => escape(value);
      const entries = [
        ['宿主条件', `年龄 ${answer('age')}${answers.age ? ' 岁' : ''} · BMI ${bmi(answers)}`],
        ['已记录饮食类别', `${recorded.length} / ${foods.length} 类 · ${eaten.length} 类有摄入`],
        ['睡眠状态', `${answer('sleep')}${answers.sleep ? ' 小时' : ''} · ${answer('routine')}`],
        ['抗生素使用', [answer('antibiotic'), ...['antibioticWhen','antibioticName'].filter(key => answers[key]).map(answer)].join(' · ')],
        ['排便转运倾向', inferred ? transitLabels[inferred] : '待进一步了解'],
        ['其他药物使用', [answer('otherDrug'), ...['otherDrugName'].filter(key => answers[key]).map(answer)].join(' · ')]
      ];
      const extra = [
        ['生理性别',answer('sex')], ['既往疾病',show(answers.conditions?.join('、') || missing)],
        ['疾病补充',answer('conditionNote')], ['排便频率',answer('bowel')], ['粪便形态',answer('bristol')],
        ['用力／排不干净',answer('strain') + ' ／ ' + answer('incomplete')],
        ['蔬菜／水果种类',answer('vegetables') + ' ／ ' + answer('fruit')],
        ['益生菌／益生元',answer('probiotic') + ' ／ ' + answer('prebiotic')],
        ['吸烟／运动／压力',answer('smoking') + ' ／ ' + answer('exercise') + ' ／ ' + answer('pressure')],
        ...stages[2].fields.filter(field => !field.warning).map(field => [field.label,answer(field.key)])
      ];
      const rows = items => items.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
      return `<section class="ecology-background"><h2>个人生态背景</h2><dl>${rows(entries)}</dl>
        <details class="ecology-info"><summary>查看记录明细</summary><dl>${rows(extra)}</dl>
          <p><strong>记录有摄入</strong> ${eaten.map(food => food.category).join('、') || '无'}</p>
          <p><strong>明确不摄入</strong> ${recorded.filter(food => !eaten.includes(food)).map(food => food.category).join('、') || '无'}</p>
          <p><strong>未填写类别</strong> ${foods.filter(food => !recorded.includes(food)).map(food => food.category).join('、') || '无'}</p></details></section>`;
    }

    function profile() {
      const inferred = inferTransit(answers);
      const mode = manual ?? inferred ?? 'medium';
      return `<div class="ecology-meta"><span class="ecology-kicker">BIOBALANCE</span>${button('review','查看回答')}</div>
        <div class="ecology-heading ecology-centered"><h1 tabindex="-1">我的肠道生态画像</h1><p>Gut Ecology Profile · 基于自述问卷</p></div>
        ${bag(mode)}<p class="ecology-muted ecology-centered">点击食玩，探索它与肠道微生物的关系。</p>
        <div data-ecology-info>${selectedInfo()}</div>
        <section class="ecology-transit"><h2>肠道转运环境模拟</h2>
          <div class="ecology-choices" aria-label="肠道转运模拟">${Object.entries(transitLabels).map(([id,label]) =>
            `<button type="button" data-ecology-transit="${id}" aria-pressed="${mode === id}">${label}</button>`).join('')}</div>
          <p class="ecology-muted">${transitCopy[mode]} ${manual ? '当前为手动模拟，问卷答案仍保留。' :
            inferred ? '当前展示问卷线索对应的模拟。' : '线索不足或互相矛盾，当前展示适中环境示例。'}</p>
          ${button('restore','恢复问卷推测状态')}
        </section>
        ${background(inferred)}${warningMarkup()}
        <p class="ecology-note">画像呈现自述的饮食资源和生态背景。食玩数量表示摄入频率档位。转运是视觉模拟，真实菌群状态与转运速度需专业检测。</p>
        <div class="ecology-actions">${button('review','修改问答')}${button('continue','下一步',true)}</div>
        ${exhibitionArchive.profileTools()}`;
    }

    function nextScreen() {
      return `<div class="ecology-heading"><p class="ecology-kicker">BIOBALANCE</p><h1 tabindex="-1">从资源画像<br>走向真实微生态。</h1><p>本次问答已生成食物画像。真实菌群组成、相对丰度及代谢状态仍需检测。</p></div>
        ${illustration(['greens','soy','lemon'])}
        <section class="ecology-info"><h2>下一阶段 · 肠道菌群检测</h2><p>这里是概念体验入口。你可以返回画像，或回到 BioBalance 首页。</p></section>
        <div class="ecology-actions">${button('profile','返回画像')}<a href="#home" class="button primary">返回 BioBalance 首页</a></div>`;
    }

    function view(subpage) {
      const currentScreen = subpage === 'welcome' ? 'intro' : screen;
      const screens = {intro,survey,profile,next:nextScreen};
      return `<section class="ecology" data-design-scope="${currentScreen === 'survey' ? 'survey-' + pageIndex : currentScreen}"><div class="ecology-shell">${currentScreen !== 'intro' && exhibitionSession.current ? '<p class="ecology-session-id">' + exhibitionSession.current.displayId + '</p>' : ''}${screens[currentScreen]()}</div></section>`;
    }

    function draw(focus) {
      pointer = { x: 0, y: 0 };
      displacement = { x: 0, y: 0 };
      persist();
      refresh();
      if (focus) {
        main.querySelector('.ecology h1')?.focus({ preventScroll:true });
        window.scrollTo(0,0);
      }
    }

    function storeInput(input) {
      if (input.type === 'checkbox') {
        const previous = answers[input.name] ?? [];
        const exclusive = ['无','以上均无','不确定'];
        const values = input.checked ? (exclusive.includes(input.value) ? [input.value] :
          [...previous.filter(value => !exclusive.includes(value)), input.value]) : previous.filter(value => value !== input.value);
        if (values.length) answers[input.name] = values;
        else delete answers[input.name];
        for (const peer of input.closest('fieldset').querySelectorAll('input')) peer.checked = values.includes(peer.value);
      } else if (input.value === '') delete answers[input.name];
      else answers[input.name] = input.value;
      const bmiOutput = main.querySelector('#ecology-bmi');
      if (bmiOutput) bmiOutput.value = bmi(answers);
      const warning = main.querySelector('[data-ecology-warning]');
      if (warning) {
        warning.innerHTML = warningMarkup();
        warning.dispatchEvent(new Event('bio-design-content', { bubbles:true }));
      }
      persist();
    }

    main.addEventListener('input', event => {
      if (event.target.matches('.ecology-form input')) storeInput(event.target);
    });
    main.addEventListener('submit', event => {
      if (!event.target.matches('.ecology-form')) return;
      event.preventDefault();
      event.target.querySelector('[data-ecology-action="forward"]').click();
    });
    main.addEventListener('click', event => {
      const target = event.target.closest('button');
      if (!target) return;
      const { ecologyAction: action, ecologyPiece: piece, ecologyTransit: transit, ecologyClear: clear } = target.dataset;
      if (piece) {
        selected = piece;
        main.querySelectorAll('[data-ecology-piece]').forEach(button =>
          button.setAttribute('aria-pressed', String(button.dataset.ecologyPiece === piece)));
        const info = main.querySelector('[data-ecology-info]');
        info.innerHTML = selectedInfo();
        info.dispatchEvent(new Event('bio-design-content', { bubbles:true }));
        return;
      }
      if (transit || action === 'restore') {
        manual = transit ?? null;
        draw(false);
        main.querySelector(transit ? `[data-ecology-transit="${transit}"]` : '[data-ecology-action="restore"]')?.focus({ preventScroll:true });
        return;
      }
      if (clear) {
        delete answers[clear];
        draw(false);
        main.querySelector(`[name="${clear}"]`)?.focus({ preventScroll:true });
        return;
      }
      if (!action) return;
      if (action === 'restart') {
        main.dispatchEvent(new CustomEvent('exhibition-restart', { bubbles: true }));
        return;
      }
      if (action === 'resume') {
        if (screen === 'intro') screen = completed ? 'profile' : 'survey';
        if (location.hash !== '#portrait') window.history.replaceState(null, '', '#portrait');
        draw(true);
        return;
      }
      if (action === 'start') exhibitionSession.start();
      if (action === 'start' || action === 'review') {
        screen = 'survey';
        if (action === 'review') pageIndex = 0;
      }
      if (action === 'back') {
        if (pageIndex > 0) pageIndex--;
        else screen = 'intro';
      }
      if (action === 'forward') {
        if (!target.closest('form').reportValidity()) return;
        if (pageIndex < pages.length - 1) pageIndex++;
        else { screen = 'profile'; manual = null; completed = true; }
      }
      if (action === 'continue') screen = 'next';
      if (action === 'profile') screen = 'profile';
      if (location.hash === '#portrait/welcome' && screen !== 'intro') window.history.replaceState(null, '', '#portrait');
      draw(true);
    });

    function easeBag(bag) {
      if (animationFrame) return;
      const settings = { slow: [.13,.10], medium: [.52,.12], fast: [1,.32] };
      const tick = () => {
        const [range, speed] = settings[bag.dataset.transit];
        const dx = pointer.x * range - displacement.x;
        const dy = pointer.y * range - displacement.y;
        displacement.x += dx * speed;
        displacement.y += dy * speed;
        bag.style.setProperty('--drag-x', displacement.x.toFixed(2) + 'px');
        bag.style.setProperty('--drag-y', displacement.y.toFixed(2) + 'px');
        animationFrame = bag.isConnected && (Math.abs(dx) > .1 || Math.abs(dy) > .1) ? requestAnimationFrame(tick) : null;
      };
      animationFrame = requestAnimationFrame(tick);
    }
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    main.addEventListener('pointerdown', event => {
      event.target.closest('[data-ecology-bag]')?.classList.add('is-pressed');
    });
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, () => {
        main.querySelector('[data-ecology-bag].is-pressed')?.classList.remove('is-pressed');
      });
    }
    main.addEventListener('pointermove', event => {
      const bag = event.target.closest('[data-ecology-bag]');
      if (!bag || reducedMotion.matches || (event.pointerType === 'touch' && !event.buttons)) return;
      const bounds = bag.getBoundingClientRect();
      pointer = { x: ((event.clientX - bounds.left) / bounds.width - .5) * 38,
        y: ((event.clientY - bounds.top) / bounds.height - .5) * 28 };
      easeBag(bag);
    });
    main.addEventListener('pointerout', event => {
      const bag = event.target.closest('[data-ecology-bag]');
      if (!bag || bag.contains(event.relatedTarget)) return;
      pointer = { x:0, y:0 };
      if (!reducedMotion.matches) easeBag(bag);
    });
    return { view, restore, isComplete: () => completed };
  };
})();
