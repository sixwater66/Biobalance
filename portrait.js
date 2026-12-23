const mountPortrait = (() => {
  const { stages, foods, capsule, frequency, warningOptions, antibioticUsed } = ecologyData;
  const transitLabels = { slow: '偏慢', medium: '适中', fast: '偏快' };
  const transitCopy = {
    slow: '凝胶更硬，食玩移动幅度小，跟随缓慢。',
    medium: '食玩悬浮在袋中部，缓慢跟随指针。',
    fast: '食玩靠近袋底，快速跟随指针。'
  };
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const ui = questionnaireUI;
  const allPages = ui.pageList;
  const allFields = stages.flatMap(stage=>stage.fields);
  const legacyPages = ['age','conditions','bowel7','symptomDays','symptomDays','symptomDays','warning',
    'diet-coffee','diet-salmon','diet-yogurt','diet-walnut','diet-beer','antibiotic','probiotic','otherDrug','sleep'];
  const used = antibioticUsed;
  const foodById = Object.fromEntries([...foods, capsule].map(food => [food.id, food]));
  const missing = '未填写';

  function bmi(answers) {
    const { height, weight } = answers;
    if (!(height >= 40 && height <= 250 && weight >= 2 && weight <= 400)) return missing;
    return (weight / (height / 100) ** 2).toFixed(1);
  }

  function inferTransit(answers) {
    const stool = Number(answers.bristol?.[0]);
    const effort=answers.gutSymptoms?.some(item=>['排便用力','排便不尽'].includes(item));
    if (!stool || (stool>=6 && effort)) return null;
    if (stool<=2) return 'slow';
    if (stool>=6) return 'fast';
    return 'medium';
  }

  const button = (action, label, primary = false) =>
    `<button type="button" data-ecology-action="${action}" class="${primary ? 'primary' : ''}">${label}</button>`;
  const illustration = ids => `<div class="ecology-illustration" aria-hidden="true"><div>${ids.map(ecologyArt).join('')}</div></div>`;

  return function mountPortrait(main, refresh) {
    let answers = {};
    let pages = allPages;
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
      pages = ui.visiblePages(answers);
      const progress = saved?.surveyProgress;
      const savedId = progress?.version===2 ? progress.pageId : legacyPages[progress?.pageIndex];
      const id = ({conditions:'gutSymptoms',bowel7:'bristol',symptomDays:'gutSymptoms',warning:'gutSymptoms',
        'diet-walnut':'diet-kimchi',otherDrug:'smoking'})[savedId] ?? savedId;
      pageIndex = Math.max(0,pages.findIndex(page=>page.id===id || page.fields.some(field=>field.key===id)));
      screen = saved?.surveyProgress?.screen ?? 'intro';
      completed = saved?.surveyProgress?.completed ?? false;
      selected = null;
      manual = saved?.gutTransitSimulation?.selectedGel ?? null;
      pointer = displacement = { x: 0, y: 0 };
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    main.addEventListener('click', event => {
      if (!event.target.closest('[data-ecology-action="physical-toys"]')) return;
      physicalToys.open(inferTransit(answers), resources => {
        for (const field of allFields) {
          if (field.food && Object.hasOwn(resources, field.food.id)) {
            setToyDiet(field, resources[field.food.id]);
          }
        }
        pageIndex=0;
        draw(false);
      });
    });

    function persist() {
      exhibitionSession.update({ answers, surveyProgress: { version: 2, pageIndex, pageId: pages[pageIndex].id, screen, completed },
        ecologyProfile: completed ? { diet: foods.map(food => frequency.indexOf(answers['diet-' + food.id])),
          transit: inferTransit(answers), physicalResources: exhibitionSession.current?.physicalBagRecognition?.resources } : null });
    }

    const warnings = () => warningOptions.filter(option => answers.warning?.includes(option));
    const warningMarkup = () => warnings().length || answers.warning?.includes('不确定')
      ? '<p class="ecology-warning" role="alert">若出现便血、黑便、严重腹痛、持续呕吐或不明原因体重下降，请尽快就医。大量出血、剧烈疼痛或无法饮水时，请及时寻求急诊帮助。</p>'
      : '';
    const answer = key => escape(questionnaireRules.labelValue(key,answers[key],answers) ?? missing);

    function survey() {
      const page = pages[pageIndex];
      const review = page.id==='review';
      const diet = page.index===0;
      const lifestyle = page.index===2;
      if(page.id==='diet-intake') return `<div class="ecology-heading"><h1>饮食资源</h1><p>先识别袋中的食玩并核对数量，已录入的食物会自动跳过问答。</p></div>
        ${ui.topicNavigation(answers,page)}
        <section class="ecology-info"><h2>拍照识别或手动录入</h2>${button('physical-toys','识别实体食玩',true)}
        <p>${exhibitionSession.current?.physicalBagRecognition?.confirmationStatus==='confirmed'?'数量已录入，请继续填写剩余食物。':'也可以跳过识别，直接填写饮食问答。'}</p></section>
        <form class="ecology-form"><div class="ecology-actions">${button('back','返回')}${button('forward','填写剩余饮食问答',true)}</div></form>`;
      const controls = page.id==='gutSymptoms' ? ui.body(page.fields,answers,warningMarkup()) : page.fields.map(field=>ui.question(field,answers)).join('');
      return `<div class="ecology-meta">${button('back','‹ 返回')}</div>
        ${ui.topicNavigation(answers,page)}
        ${diet?'':lifestyle?ui.lifestyleHeading(page.id):`<div class="ecology-heading"><p class="ecology-kicker">ECOLOGY PROFILE</p><h1 tabindex="-1">${page.title}</h1><p>${page.subtitle}</p></div>`}
        <form class="ecology-form questionnaire-form ${diet||lifestyle?'diet-form':''} ${lifestyle?'lifestyle-form':''}">${controls}
          ${page.fields.some(field=>field.key==='height') ? `<p class="ecology-note"><strong>BMI · <output id="ecology-bmi">${bmi(answers)}</output></strong><br>仅用于描述身体背景。</p>` : ''}
          ${review?ui.review(answers)+'<p class="ecology-note">可返回修改回答。未回答的项目会保留为空，生成后可在生态画像里查看记录。</p>':'<p class="ecology-muted">可以跳过不清楚或不愿回答的问题。</p>'}
          <div class="ecology-actions">${button('back','上一步')}${button('forward',review?'生成生态画像':diet?(answers[page.id]==null?'跳过本题':'下一题'):'下一步',true)}</div>
        </form>`;
    }

    function intro() {
      return `<div class="ecology-heading"><p class="ecology-kicker">BIOBALANCE</p><h1 tabindex="-1">认识你体内的<br>另一个生态世界。</h1><p>每一次饮食和生活选择，都可能改变肠道微生物共享的资源与环境。</p></div>
        ${illustration(['greens','lemon','coffee','avocado','yogurt','salmon'])}
        <section class="ecology-intro-text"><h2>建立你的肠道生态画像</h2><p>依次完成饮食资源、肠道运行与生活方式。把饮食答案变成透明捏捏袋里的食玩，探索它们与微生物的关系。</p>
        <p class="ecology-muted">约 3–5 分钟 · 2037 未来情境模拟。问答保留在当前标签页，结束体验后清除。公开纪念档案只分享饮食构成和模拟协同摘要。</p></section>
        ${ui.introduction()}
        <div class="ecology-actions">${exhibitionSession.current ? button('resume','继续上次体验',true) + button('restart','重新开始') : button('start','开始新的体验',true)}</div>`;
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
            return `<button type="button" class="ecology-piece" data-ecology-piece="${id}" aria-label="${food.name}" aria-pressed="${selected === id}"
                style="--tilt:${(index * 13 % 25) - 12}deg;--jitter:${(index * 17 % 15) - 7}px;--delay:${(index % 9) * -.37}s">
              <span class="ecology-piece-art" aria-hidden="true">${ecologyArt(id)}</span></button>`;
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
      const available=foods.filter(food=>food.id!=='walnut'||frequency.includes(answers['diet-walnut']));
      const recorded = available.filter(food => frequency.includes(answers['diet-' + food.id]));
      const eaten = recorded.filter(food => answers['diet-' + food.id] !== frequency[0]);
      const show = value => escape(value);
      const entries = [
        ['宿主条件', `年龄 ${answer('age')}${answers.age ? ' 岁' : ''} · BMI ${bmi(answers)}`],
        ['已记录饮食类别', `${recorded.length} / ${available.length} 类 · ${eaten.length} 类有摄入`],
        ['睡眠状态', `${answer('sleep')}${answers.sleep ? ' 小时' : ''} · ${answer('routine')}`],
        ['抗生素使用', [answer('antibiotic'), ...['antibioticWhen','antibioticName'].filter(key => answers[key]).map(answer)].join(' · ')],
        ['排便转运倾向', inferred ? transitLabels[inferred] : '待进一步了解'],
      ];
      const extra = [
        ['生理性别',answer('sex')], ['既往疾病',show(answers.conditions?.join('、') || missing)],
        ['疾病补充',answer('conditionNote')], ['粪便形态',answer('bristol')],
        ['益生菌／益生元',answer('probiotic') + ' ／ ' + answer('prebiotic')],
        ['吸烟／运动／压力',answer('smoking') + ' ／ ' + answer('exercise') + ' ／ ' + answer('pressure')],
        ['饮酒记录',answer(questionnaireRules.alcoholKey(answers))],
        ['近期腹部和排便感受',answer('gutSymptoms')],
        ['留意信号',answer('warning')]
      ];
      const rows = items => items.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
      return `<section class="ecology-background"><h2>个人生态背景</h2><dl>${rows(entries)}</dl>
        <details class="ecology-info"><summary>查看记录明细</summary><dl>${rows(extra)}</dl>
          <p><strong>记录有摄入</strong> ${eaten.map(food => food.category).join('、') || '无'}</p>
          <p><strong>明确不摄入</strong> ${recorded.filter(food => !eaten.includes(food)).map(food => food.category).join('、') || '无'}</p>
          <p><strong>未填写类别</strong> ${available.filter(food => !recorded.includes(food)).map(food => food.category).join('、') || '无'}</p></details></section>`;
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
        ${background(inferred)}${ui.observations(answers)}${warningMarkup()}
        <p class="ecology-note">画像呈现自述的饮食资源和生态背景。食玩数量表示摄入频率档位。转运是视觉模拟，真实菌群状态与转运速度需专业检测。</p>
        <div class="ecology-actions">${button('review','修改问答')}${button('continue','进入微生态管理',true)}</div>
        <p class="ecology-note">完成微生态工作区的环境监测、模式比较、资源协商、执行反馈四个阶段后，才能打印档案标签。</p>
        `;
    }

    function nextScreen() {
      return `<div class="ecology-heading"><p class="ecology-kicker">BIOBALANCE</p><h1 tabindex="-1">从资源画像<br>走向真实微生态。</h1><p>本次问答已生成食物画像。真实菌群组成、相对丰度及代谢状态仍需检测。</p></div>
        ${illustration(['greens','soy','lemon'])}
        <section class="ecology-info"><h2>下一阶段 · 肠道菌群检测</h2><p>这里是概念体验入口。你可以返回画像，或回到 BioBalance 首页。</p></section>
        <div class="ecology-actions">${button('profile','返回画像')}<a href="#home" class="button primary">返回 BioBalance 首页</a></div>`;
    }

    function view(subpage) {
      return viewContent(subpage);
    }

    function viewContent(subpage) {
      const currentScreen = subpage === 'welcome' ? 'intro' : screen;
      const screens = {intro,survey,gel:gelScreen,profile,next:nextScreen};
      return `<section class="ecology" data-design-scope="${currentScreen === 'survey' ? 'questionnaire-' + pages[pageIndex].id : currentScreen}"><div class="ecology-shell">${currentScreen !== 'intro' && exhibitionSession.current ? '<p class="ecology-session-id">' + exhibitionSession.current.displayId + '</p>' : ''}${screens[currentScreen]()}</div></section>`;
    }

    function gelScreen() {
      const inferred=inferTransit(answers);
      const name={slow:'慢',medium:'匀速',fast:'快'}[inferred??'medium'];
      return `<div class="ecology-heading"><h1>加入现场模拟底胶</h1><p>${inferred?'根据肠道问答，本轮体验倾向为「'+name+'」。':'现有回答不足以确定倾向，本轮使用「匀速」模拟默认值。'}</p>
        <p>请取用现场标有「${name}」的底胶，加入透明捏捏袋。</p>
        <p class="ecology-muted">这里的推荐仅用于现场模拟体验。</p></div>
        <form data-gel-form><button type="submit" class="primary">已加入底胶，生成生态画像</button></form>`;
    }

    function draw(focus) {
      const currentId=pages[pageIndex]?.id;
      pages=ui.visiblePages(answers);
      pageIndex=Math.max(0,pages.findIndex(page=>page.id===currentId));
      pointer = { x: 0, y: 0 };
      displacement = { x: 0, y: 0 };
      persist();
      refresh();
      if (focus) {
        main.querySelector('.ecology h1')?.focus({ preventScroll:true });
        window.scrollTo(0,0);
      }
    }

    function syncProgress() {
      const label=main.querySelector('#questionnaire-answer-progress');
      const progress=ui.answerProgress(answers,pages[pageIndex]);
      if(label.textContent!==progress) label.textContent=progress;
    }

    function jumpToTopic(topic,focusSlider=false) {
      const form=main.querySelector('.questionnaire-form');
      const slider=main.querySelector('[data-topic-slider]');
      if (!form.reportValidity()) {
        slider.value=pages[pageIndex].index;
        ui.showTopicPosition(slider);
        return;
      }
      const destination=pages.findIndex(page=>page.index===topic);
      if (destination<0 || destination===pageIndex) return;
      pageIndex=destination;
      draw(!focusSlider);
      if (focusSlider) {
        main.querySelector('[data-topic-slider]').focus({preventScroll:true});
        window.scrollTo(0,0);
      }
    }

    function updateFeedback(field,value) {
      const feedback=main.querySelector(`[data-question-feedback="${field.key}"]`);
      const copy=questionnaireKnowledge.feedback(field,value);
      if (feedback) {
        feedback.hidden=!copy;
        feedback.querySelector('p').textContent=copy;
        feedback.dispatchEvent(new Event('bio-design-content',{bubbles:true}));
      }
    }

    function storeInput(input) {
      const key=input.name;
      const field=allFields.find(item=>item.key===key);
      if (!field || !input.validity.valid) return;
      if (input.type === 'checkbox') {
        const previous=answers[key]??[];
        const exclusive=['无','以上均无','不确定',ecologyData.noWeekUse];
        const values=input.checked ? (exclusive.includes(input.value) ? [input.value] :
          [...previous.filter(value=>!exclusive.includes(value)),input.value]) : previous.filter(value=>value!==input.value);
        if(values.length) answers[key]=values;
        else delete answers[key];
        for(const peer of input.closest('fieldset').querySelectorAll('input[type=checkbox]')) peer.checked=values.includes(peer.value);
      } else if (input.value==='') delete answers[key];
      else answers[key]=input.value;
      const weekOutput=main.querySelector(`[data-week-value="${key}"]`);
      if(weekOutput) weekOutput.value=ui.weekStatus(answers[key]);
      const sliderOutput=main.querySelector(`[data-slider-value="${key}"]`);
      if(sliderOutput) {
        const track=main.querySelector(`#ecology-${key}`);
        const entry=main.querySelector(`#ecology-${key}-number`);
        const value=answers[key];
        sliderOutput.value=value==null?'未填写':value+' '+field.unit;
        track.dataset.neutral=String(value==null);
        if(input!==track) track.value=value??field.start;
        if(input!==entry) entry.value=value??'';
      }
      const clear=main.querySelector(`[data-ecology-clear="${key}"]`);
      if(clear) clear.hidden=answers[key]==null;
      const follow=main.querySelector(`[data-question-follow="${key}"]`);
      if(follow) {
        const show=field.showFollow ? field.showFollow(answers[key],answers) : frequency.indexOf(answers[key])>0;
        follow.hidden=!show;
        follow.querySelectorAll('input').forEach(child=>{
          const spec=field.follow.find(item=>item.key===child.name);
          const visible=show && (!spec?.when || spec.when(answers[key]));
          child.disabled=!visible;
          child.closest('[data-follow-item]').hidden=!visible;
          if(!visible) {
            delete answers[child.name];
            if(child.matches('[type=radio],[type=checkbox]')) child.checked=false;
            else child.value='';
            const weekStatus=follow.querySelector(`[data-week-value="${child.name}"]`);
            if(weekStatus) weekStatus.value=ui.weekStatus();
            const clearAnswer=follow.querySelector(`[data-ecology-clear="${child.name}"]`);
            if(clearAnswer) clearAnswer.hidden=true;
            const note=follow.querySelector(`[data-question-feedback="${child.name}"]`);
            if(note) note.hidden=true;
          }
        });
      }
      const bmiOutput=main.querySelector('#ecology-bmi');
      if(bmiOutput) bmiOutput.value=bmi(answers);
      const warning=main.querySelector('[data-ecology-warning]');
      if(warning) {
        warning.innerHTML=warningMarkup();
        warning.dispatchEvent(new Event('bio-design-content',{bubbles:true}));
      }
      updateFeedback(field,answers[key]);
      persist();
      syncProgress();
    }

    function setToyDiet(field, level) {
      const id = field.food.id;
      answers.dietToys ??= {};
      answers.dietToys[id] = level;
      delete answers.dietWeek?.[id];
      delete answers.dietDays?.[id];
      if (level === 0) delete answers.dietDetails?.[id];
      setDietFrequency(field, level);
    }

    function setDietFrequency(field,count) {
      if(count==null) delete answers[field.key];
      else answers[field.key]=frequency[count>=5?3:count>=2?2:count];
      if(!count) field.follow?.forEach(item=>delete answers[item.key]);
    }

    function updateFoodDiary(field,day) {
      const id=field.food.id;
      const selected=answers.dietWeek?.[id]??[];
      const days=day==='none'?[]:selected.includes(day)?selected.filter(item=>item!==day):[...selected,day].sort();
      const count=days.length || (day==='none'?0:null);
      if(count==null) delete answers.dietWeek?.[id];
      else {
        answers.dietWeek ??= {};
        answers.dietWeek[id]=days;
      }
      setDietFrequency(field,count);
    }

    function updateDietCount(field,count) {
      const id=field.food.id;
      answers.dietDays ??= {};
      answers.dietDays[id]=count;
      delete answers.dietWeek?.[id];
      if(count===0) delete answers.dietDetails?.[id];
      setDietFrequency(field,count);
    }

    function updateDietDetail(field,choice) {
      const id=field.food.id;
      const {dietDetail:group,dietIndex:index}=choice.dataset;
      const value=Number(index);
      answers.dietDetails ??= {};
      const details=answers.dietDetails[id]??={};
      const selected=details[group]??[];
      details[group]=selected.includes(value)?selected.filter(item=>item!==value):
        choice.hasAttribute('data-multiple')?[...selected,value]:[value];
      if(details[group].length && answers[field.key]===frequency[0]) {
        delete answers.dietDays?.[id];
        delete answers.dietWeek?.[id];
        setDietFrequency(field,null);
      }
    }

    main.addEventListener('input',event=>{
      const input=event.target;
      if(input.hasAttribute('data-topic-slider')) {
        ui.showTopicPosition(input);
        return;
      }
      if(input.dataset.dietRange) {
        const field=allFields.find(item=>item.key===input.dataset.dietRange);
        const count=Number(input.value);
        updateDietCount(field,count);
        const diary=input.closest('.diet-diary');
        diary.querySelector('[data-diet-status]').textContent=count+' / 7 天';
        diary.querySelector('[data-diet-day="none"]').setAttribute('aria-pressed',String(count===0));
        diary.querySelector('[data-ecology-clear]').hidden=false;
        diary.querySelectorAll('[data-diet-detail]').forEach(option=>{
          if(count===0) option.setAttribute('aria-pressed','false');
        });
        diary.querySelector('[data-diet-legacy]')?.remove();
        input.setAttribute('aria-valuetext',count+' 天');
        main.querySelector('[data-ecology-action="forward"]').textContent='下一题';
        updateFeedback(field,answers[field.key]);
        persist();
        syncProgress();
        return;
      }
      if(input.matches('.ecology-form input')) storeInput(input);
    });
    main.addEventListener('change',event=>{
      if(event.target.hasAttribute('data-topic-slider')) jumpToTopic(Number(event.target.value),true);
    });
    main.addEventListener('submit', event => {
      if(event.target.matches('[data-gel-form]')) {
        event.preventDefault();
        if(!event.target.reportValidity()) return;
        const selectedGel=inferTransit(answers)??'medium';
        const current=exhibitionSession.current;
        exhibitionSession.update({gutTransitSimulation:{inferredTransit:inferTransit(answers),recommendedGel:inferTransit(answers),selectedGel,confirmedAt:new Date().toISOString()},
          physicalExperience:{...current.physicalExperience,gelAdded:true}});
        manual=selectedGel;completed=true;screen='profile';draw(true);return;
      }
      if (!event.target.matches('.ecology-form')) return;
      event.preventDefault();
      event.target.querySelector('[data-ecology-action="forward"]').click();
    });
    main.addEventListener('click', event => {
      const slider=event.target.closest('.questionnaire-track[data-neutral=true]');
      if(slider) storeInput(slider);
      const target = event.target.closest('button');
      if (!target) return;
      const { ecologyAction: action, ecologyPiece: piece, ecologyTransit: transit, ecologyClear: clear } = target.dataset;
      const {knowledgeDismiss,reviewStage}=target.dataset;
      const {dietDay,dietKey,dietCount,dietDetail,dietIndex,toyDiet}=target.dataset;
      if (toyDiet !== undefined) {
        const field = allFields.find(item => item.key === dietKey);
        if (!field?.food || !Object.hasOwn(answers.dietToys ?? {}, field.food.id)) return;
        setToyDiet(field, Number(toyDiet));
        persist();
        refresh();
        main.querySelector('[data-toy-diet="' + toyDiet + '"]')?.focus();
        return;
      }
      if(dietKey) {
        const field=allFields.find(item=>item.key===dietKey);
        let selector;
        if(dietDetail!=null) {
          updateDietDetail(field,target);
          selector=`[data-diet-detail="${dietDetail}"][data-diet-index="${dietIndex}"]`;
        } else if(field.diary.style==='week') {
          updateFoodDiary(field,dietDay==='none'?'none':Number(dietDay));
          selector=`[data-diet-day="${dietDay}"]`;
        } else {
          updateDietCount(field,Number(dietCount??0));
          selector=dietCount==null?'[data-diet-day="none"]':`[data-diet-count="${dietCount}"]`;
        }
        draw(false);
        main.querySelector(selector)?.focus({preventScroll:true});
        return;
      }
      const topic=target.dataset.topic??reviewStage;
      if(topic!=null) {
        jumpToTopic(Number(topic));
        return;
      }
      if(knowledgeDismiss) {
        target.closest('[data-question-feedback]').hidden=true;
        main.querySelector(`[name="${knowledgeDismiss}"]:checked, [name="${knowledgeDismiss}"], [data-diet-key="${knowledgeDismiss}"]`)?.focus();
        return;
      }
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
        if(clear.startsWith('diet-')) {
          const id=clear.slice(5);
          delete answers.dietWeek?.[id];
          delete answers.dietDays?.[id];
          delete answers.dietDetails?.[id];
        }
        allFields.find(field=>field.key===clear)?.follow?.forEach(field=>delete answers[field.key]);
        draw(false);
        main.querySelector(`[name="${clear}"],[data-diet-key="${clear}"]`)?.focus({ preventScroll:true });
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
        if (action === 'review') pageIndex = pages.length - 1;
      }
      if (action === 'back') {
        if (pageIndex > 0) pageIndex--;
        else screen = 'intro';
      }
      if (action === 'forward') {
        if (!target.closest('form').reportValidity()) return;
        if (pageIndex < pages.length - 1) pageIndex++;
        else { screen = 'gel'; manual = null; }
      }
      if (action === 'continue') {persist();location.hash='#microbes';return;}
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
