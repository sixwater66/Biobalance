const questionnaireUI = (() => {
  const { stages, symptoms } = ecologyData;
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const pageList = stages.flatMap((stage,index)=>stage.pages.map((fields,part)=>({
    ...stage, index, part, fields, count:stage.pages.length, id:fields[0]?.key ?? (index===0 && part===0?'diet-intake':'review')
  })));
  const visiblePages = answers => pageList.filter(page => !page.fields[0]?.food ||
    !Object.hasOwn(answers.dietToys ?? {}, page.fields[0].food.id));
  const sources = questionnaireKnowledge.sources;
  const sourceLinks = items=>items.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join(' · ');
  const introduction = () => `<details class="ecology-info questionnaire-sources"><summary>问卷依据与使用范围</summary>
    <p>参考 Bristol、GSRS、Rome IV、食物频率问卷及生活方式与药物暴露研究，简化记录饮食、肠道感受与生活背景，作为微生态模拟的输入。</p>
    <p>本问卷未经过独立临床信效度验证，不能替代完整量表、诊断或真实菌群检测。</p><p>${sourceLinks(sources)}</p></details>`;
  const stoolPaths=[
    'M18 29a7 8 0 1 0 1 0m14-9a7 7 0 1 0 1 0m2 22a7 7 0 1 0 1 0m12-11a8 7 0 1 0 1 0m14-10a7 7 0 1 0 1 0m2 22a8 7 0 1 0 1 0m13-12a6 7 0 1 0 1 0',
    'M17 23q5-9 15-5q8-7 15 0q10-6 17 1q12-2 15 5q14 3 10 13q-4 8-16 6q-7 8-17 2q-7 6-15 0q-10 7-17-1q-13 2-15-8q-3-9 8-13Z',
    'M10 32q2-13 19-15q11-3 20 0q13-2 25 2q17 4 16 15t-13 12H23Q9 43 10 32Z',
    'M9 33q7-13 28-12q21 0 37 8q9 4 16 2q8-1 7 5q-2 7-13 9q-13 2-31-4q-21-7-33-1q-11 5-11-7Z',
    'M8 25q0-8 12-10q12 0 13 8q-2 10-15 9q-10-1-10-7Zm34-7q5-7 15-3q11 4 6 11q-5 7-16 3q-9-3-5-11Zm25 23q2-9 15-9q13 0 12 7q-2 10-16 10q-13 0-11-8ZM19 43q3-8 15-7q14 0 15 8q0 8-16 8q-17 0-14-9Z',
    'M7 29l12-6 4-7 10 3 8-5 12 4 9-7 10 4 5 6-7 5-16 2-6 6-13-3-12 6-10-2Zm51 7 8-2 5 3 9-5 13 6-6 9-12-1-7 5-9-4Zm-43 7 6-4 12 3 12-3 8 7-7 6-19 1Z',
    'M8 29q-4-6 12-9q7-9 20-7q9 1 16-3q15 0 20 8q20 1 17 13q8 10-9 14q-9 10-24 6q-11 8-25 1q-17 1-19-7Q3 41 8 29Z'
  ];
  function stoolArt(index) {
    return `<svg aria-hidden="true" viewBox="0 0 100 60"><path fill="${['#764b46','#865244','#a06648','#a3714e','#b7855d','#bf9063','#daa768'][index]}" d="${stoolPaths[index]}"/>${index===2?'<path d="M27 18l5 8-4 6m20-15 5 6-2 8m18-13 3 8-4 4" stroke="#6e4738" fill="none" stroke-width="2"/>':''}${index===3||index===6?'<path d="M21 30Q41 17 73 31" stroke="#fff" opacity=".45" fill="none" stroke-width="2" stroke-linecap="round"/>':''}</svg>`;
  }
  const scenePaths = {
    antibiotic:'M5 18a4 4 0 0 1 0-6l7-7a4 4 0 0 1 6 6l-7 7a4 4 0 0 1-6 0zm4-10 6 6',
    probiotic:'M4 15a8 8 0 0 1 16-6 8 8 0 0 1-16 6zm3-4h2m6-2h2m-5 6h1',
    prebiotic:'M5 18C5 10 11 6 19 4c0 8-5 14-14 14zm2-2 8-8',
    smoking:'M3 14h16v4H3zm13 0v4m1-7c3-1 1-3 3-4m-7 4c3-2 1-4 3-6',
    sleep:'M19 15a8 8 0 0 1-10-10 8 8 0 1 0 10 10Z',
    exercise:'M3 10v4m3-7v10m12-10v10m3-7v4M6 12h12'
  };
  const sceneArt = (key,index)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${scenePaths[key]}" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${index===0?'<path d="M4 20 20 4" stroke="currentColor" stroke-width="1.5"/>':''}</svg>`;
  const action = (name,label,value)=>`<button type="button" class="ecology-quiet" data-${name}="${value}">${label}</button>`;
  const note = (id,text) => `<div class="questionnaire-feedback" data-question-feedback="${id}" aria-live="polite"${text?'':' hidden'}>
    <p>${text||''}</p>${action('knowledge-dismiss','关闭',id)}</div>`;

  const {weekdays,noWeekUse}=ecologyData;
  const lifestyleTitles={antibiotic:'抗生素',probiotic:'益生菌补充剂',prebiotic:'益生元补充剂',
    smoking:'吸烟记录',sleep:'睡眠与作息',exercise:'运动与压力'};
  const lifestyleHeading=key=>`<div class="diet-hero lifestyle-hero">${sceneArt(key)}<h1 tabindex="-1">${lifestyleTitles[key]}</h1></div>`;
  const weekStatus=value=>!value?.length?'未记录':value.includes(noWeekUse)?'0 / 7 天':value.length+' / 7 天';
  const choiceLayouts={stool:'questionnaire-stool',scene:'questionnaire-scenes',week:'diet-week-grid lifestyle-week',
    frequency:'lifestyle-frequency', 'day-count':'diet-week-grid lifestyle-day-count'};
  function lastWeekLabel() {
    const {startedAt,offset}=exhibitionSession.current;
    const local=new Date(Date.parse(startedAt)+offset*60000);
    const lastMonday=local.getUTCDate()-(local.getUTCDay()+6)%7-7;
    local.setUTCDate(lastMonday);
    const format=date=>date.getUTCMonth()+1+'月'+date.getUTCDate()+'日';
    const from=format(local);
    local.setUTCDate(local.getUTCDate()+6);
    return from+'—'+format(local);
  }
  function foodOptions(field,answers,group,items,icons,mode,multiple=false) {
    const values=answers.dietDetails?.[field.food.id]?.[group]??[];
    return `<div class="diet-options diet-options-${mode}" data-diet-group-label="${group}">
      ${items.map((label,i)=>`<button type="button" data-diet-detail="${group}" data-diet-index="${i}" data-diet-key="${field.key}"
        ${multiple?'data-multiple':''} aria-pressed="${values.includes(i)}"><span aria-hidden="true" class="diet-option-art">
        ${icons[i]??ecologyArt(field.food.id)}</span><span>${label}</span></button>`).join('')}</div>`;
  }
  const cupArt=Array.from({length:4},(_,i)=>`<svg viewBox="0 0 36 36"><path d="M25 13h3a4 4 0 0 1 0 8h-4" fill="none" stroke="#8d6645" stroke-width="2"/><path d="M7 11h19l-2 15q-7 5-15 0Z" fill="#eee0cc" stroke="#8d6645"/><path d="M9 ${21-i*3}h15l-1 5q-6 3-12 0Z" fill="#9d6b43"/><ellipse cx="16.5" cy="11" rx="9.5" ry="2.5" fill="#c59c75"/></svg>`);
  const spoonArt=Array.from({length:4},(_,i)=>`<svg viewBox="0 0 36 36"><path d="M17 21 29 8q2-2 3 0L22 24" fill="none" stroke="#8f987a" stroke-width="3" stroke-linecap="round"/><ellipse cx="13" cy="24" rx="${6+i}" ry="5" transform="rotate(-32 13 24)" fill="#eddfae" stroke="#9a8150"/><ellipse cx="13" cy="24" rx="${3+i}" ry="2.5" transform="rotate(-32 13 24)" fill="#d9ad52"/></svg>`);
  function foodDiary(field,answers,follow,clear) {
    const {food,key,diary}=field;
    const {style}=diary;
    const toyLevel=answers.dietToys?.[food.id];
    if (toyLevel != null) {
      return `<section class="diet-diary" aria-labelledby="food-diary-title">
        <div class="diet-hero">${ecologyArt(food.id)}<div><h1 id="food-diary-title" tabindex="-1">${food.category}</h1>
        <p>已从你确认的食玩数量录入，也可在这里调整。</p></div></div>
        <fieldset class="diet-week"><legend>食玩问答</legend><div class="diet-week-actions">
        ${questionnaireRules.toyDietLabels.map((label, level) => `<button type="button" data-diet-key="${key}"
          data-toy-diet="${level}" aria-pressed="${toyLevel === level}">${label}</button>`).join('')}
        </div></fieldset>${follow}</section>`;
    }
    const picked=answers.dietWeek?.[food.id];
    const count=picked?.length??answers.dietDays?.[food.id];
    const legacy=count==null && answers[key]!=null;
    const status=count!=null ? count+' / 7 天' : legacy ? '已有旧记录' : '未记录';
    const zero=`<button type="button" data-diet-day="none" data-diet-key="${key}" aria-pressed="${count===0}">上周没${['coffee','tea','beer'].includes(food.id)?'喝':'吃'}</button>`;
    const date=lastWeekLabel();
    const week=`<div class="diet-week-grid">${weekdays.map((day,i)=>`<button type="button" data-diet-day="${i}" data-diet-key="${key}"
      aria-pressed="${picked?.includes(i)??false}">${day}</button>`).join('')}</div>`;
    const dayChoices=`<div class="diet-week-grid diet-number-grid">${Array.from({length:7},(_,i)=>`<button type="button" data-diet-count="${i+1}" data-diet-key="${key}" aria-pressed="${count===i+1}">${i+1} 天</button>`).join('')}</div>`;
    const range=`<div class="diet-range"><input type="range" min="0" max="7" step="1" value="${count??0}" data-diet-range="${key}"
      aria-label="${food.category}上周摄入天数" aria-valuetext="${count==null?'未记录':count+' 天'}">
      <div aria-hidden="true">${[0,1,2,3,4,5,6,7].map(n=>'<span>'+n+' 天</span>').join('')}</div></div>`;
    let details='';
    if(style==='cups') details=`<section class="diet-detail-panel"><h2>上周喝的时候，通常一天喝多少？ <small>选填</small></h2>
      ${foodOptions(field,answers,'amount',diary.items,cupArt,'cups')}</section>`;
    if(style==='portion') details=`<section class="diet-detail-panel"><h2>${diary.prompt} <small>选填</small></h2>
      ${foodOptions(field,answers,'amount',diary.items,food.id==='avocado'?spoonArt:[],'portion')}</section>`;
    if(style==='meals') details=`<section class="diet-detail-panel"><h2>上周在哪些餐次吃过？ <small>选填 · 可多选</small></h2>
      ${foodOptions(field,answers,'meal',['早餐','午餐','晚餐'],['🍳','🍚','🥗'],'meals',true)}
      ${diary.sources?`<h2>吃过哪些来源？ <small>选填 · 可多选</small></h2>${foodOptions(field,answers,'source',diary.sources,['🥚','🐟','🍗','🥩','🫘','🥛'],'types',true)}`:''}</section>`;
    if(style==='types') details=`<section class="diet-detail-panel"><h2>上周吃过哪些？ <small>选填 · 可多选</small></h2>
      ${foodOptions(field,answers,'type',food.representativeFoods.split('、'),diary.icons,'types',true)}</section>`;
    const drink=['coffee','tea','beer'].includes(food.id);
    const question=style==='week'?'上周你哪几天吃过这类食物？':
      food.id==='beer'?'上周有几天饮酒？':`上周有几天${drink?'喝过这类饮品':'吃过这类食物'}？`;
    return `<section class="diet-diary diet-style-${style}" data-diet-style="${style}" aria-labelledby="food-diary-title">
      <div class="diet-hero">${ecologyArt(food.id)}<div>
        <h1 id="food-diary-title" tabindex="-1">${food.category}</h1>
        <p>代表食物：${food.representativeFoods}</p></div></div>
      ${details}
      <fieldset class="diet-week"><legend>${question}</legend>
        <div class="diet-week-header"><span>${date}${style==='week'?' · 同一天只选一次':''}</span><output data-diet-status aria-live="polite">${status}</output></div>
        ${style==='week'?week:style==='range'||style==='types'?range:dayChoices}
        <div class="diet-week-actions">${zero}${clear}</div>
        ${legacy?`<p data-diet-legacy class="ecology-muted">旧记录：${escape(questionnaireRules.labelValue(key,answers[key]))}。可重新记录上周天数。</p>`:''}
      </fieldset>
      ${follow}${note(key,questionnaireKnowledge.feedback(field,answers[key]))}
    </section>`;
  }
  function question(field,answers,disabled=false) {
    const {key,label,type,options,food,layout}=field;
    const value=answers[key];
    const content=questionnaireKnowledge.feedback(field,value);
    const condition=field.showFollow ?? (food ? answer=>ecologyData.frequency.indexOf(answer)>0 : ()=>true);
    const follow=field.follow?.length ? `<div class="questionnaire-follow" data-question-follow="${key}"${condition(value,answers)?'':' hidden'}>
      ${field.follow.map(child=>{
        const hidden=!condition(value,answers) || (child.when&&!child.when(value));
        return `<div data-follow-item="${child.key}"${hidden?' hidden':''}>${question(child,answers,hidden)}</div>`;
      }).join('')}</div>` : '';
    const clear=`<button type="button" class="ecology-quiet questionnaire-clear" data-ecology-clear="${key}"${value==null?' hidden':''}>清除回答</button>`;
    if(food) return foodDiary(field,answers,follow,clear);
    if(layout==='slider') return `<fieldset class="ecology-question questionnaire-slider"><legend>${label}</legend>
      <div class="questionnaire-slider-value"><output for="ecology-${key}" data-slider-value="${key}">${value==null?'未填写':escape(value)+' '+field.unit}</output>
      ${clear}</div><label class="questionnaire-direct">直接输入（${field.unit}）
        <input class="ecology-input" id="ecology-${key}-number" name="${key}" data-slider-entry type="number"
          min="${field.min}" max="${field.max}" step="${field.step}" inputmode="${field.step<1?'decimal':'numeric'}"
          placeholder="未填写" value="${escape(value??'')}"></label><input class="questionnaire-track" id="ecology-${key}" name="${key}" aria-label="${label}（${field.unit}）"
        type="range" min="${field.min}" max="${field.max}" step="${field.step}" value="${escape(value??field.start)}" data-neutral="${value==null}">
      <div class="questionnaire-scale"><span>${field.min} ${field.unit}</span><span>${field.max} ${field.unit}</span></div>${note(key,content)}</fieldset>`;
    if(options) {
      return `<fieldset class="ecology-question"><legend>${label}</legend>
        ${field.examples?'<p class="ecology-muted supplement-examples">'+field.examples+'</p>':''}
        ${layout==='week'?`<div class="diet-week-header"><span>${lastWeekLabel()}</span><output data-week-value="${key}" aria-live="polite">${weekStatus(value)}</output></div>`:''}
        <div class="ecology-choices ${choiceLayouts[layout]??''}">
        ${options.map((option,index)=>{
          const multi=type==='multi';
          const checked=multi?value?.includes(option):value===option;
          return `<label><input type="${multi?'checkbox':'radio'}" name="${key}" value="${escape(option)}" ${disabled?'disabled':''} ${checked?'checked':''}>
            <span>${layout==='stool'?stoolArt(index)+'<b>'+ (index+1)+' 型</b>':layout==='scene'?sceneArt(key,index):layout==='frequency'?'<i aria-hidden="true"></i>':''}
            ${field.labels?.[index]??option}</span></label>`;
        }).join('')}</div>${clear}${note(key,content)}${follow}</fieldset>`;
    }
    return `<div class="ecology-question"><label for="ecology-${key}">${label}</label>
      <input class="ecology-input" id="ecology-${key}" name="${key}" type="${type}" value="${escape(value??'')}" ${disabled?'disabled':''}
      ${type==='number'?`min="${field.min}" max="${field.max}" step="${field.step}" inputmode="decimal"`:'maxlength="100" autocomplete="off"'}>${note(key,content)}</div>`;
  }
  function body(fields,answers,warning) {
    const [symptomField,warningField,historyField]=fields;
    const selected=answers.gutSymptoms??[];
    const symptomLabel=key=>symptoms.find(item=>item.key===key).label;
    const options=labels=>`<div class="ecology-choices gut-options">${labels.map(label=>
      `<label><input type="checkbox" name="gutSymptoms" value="${label}" ${selected.includes(label)?'checked':''}>
         <span>${label}</span></label>`).join('')}</div>`;
    const zones=[
      ['食管与胃',['reflux','full','nausea']],
      ['肠道',['noise','bloat','pain']],
      ['排便',['strain','incomplete']]
    ];
    return `<section class="gut-intake">
      <fieldset class="ecology-question questionnaire-body"><legend>近期的腹部和排便感受</legend>
        <p class="ecology-muted">直接选择感受。图中位置仅帮助找到选项；腹痛、腹胀等可出现在不同位置。</p>
        <div class="gut-map">
          <svg viewBox="0 0 100 220" aria-hidden="true"><path d="M23 4h54c-6 17-5 33 0 47 8 20 12 32 12 56l5 101H64l-9-20H45l-9 20H6l5-101c0-24 4-36 12-56 5-14 6-30 0-47Z" fill="#e2ecdc" stroke="#afc1a5" stroke-width="2"/><path d="M50 24v27c0 8 15 3 15 14 0 13-22 17-31 14" stroke="#c59663" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M33 103h34v45H33v-45m6 8h21m-21 10h21m-21 10h21m-21 10h21m-10 7v22" stroke="#7d986f" stroke-width="4" fill="none" stroke-linejoin="round"/></svg>
          <div>${zones.map(([label,keys])=>`<div class="gut-zone"><b>${label}</b>${options(keys.map(symptomLabel))}</div>`).join('')}</div>
        </div>
        ${options(['以上均无','不确定'])}
        <button type="button" class="ecology-quiet questionnaire-clear" data-ecology-clear="gutSymptoms"${selected.length?'':' hidden'}>清除回答</button>
        ${note('gutSymptoms',questionnaireKnowledge.feedback(symptomField,selected))}
      </fieldset>
      ${question(warningField,answers)}<div data-ecology-warning>${warning}</div>
      ${question(historyField,answers)}
    </section>`;
  }
  function hasAnswer(answers,field) {
    const value=answers[field.key];
    return value!=null && value!=='' && (!Array.isArray(value)||value.length>0);
  }
  function answerProgress(answers,page) {
    const all=visiblePages(answers).flatMap(item=>item.fields);
    const answered=all.filter(field=>hasAnswer(answers,field)).length;
    const percent=Math.round(answered/all.length*100);
    if(!page.fields.length) return `已答 ${answered} / ${all.length} 题 · ${percent}%`;
    const currentPages=visiblePages(answers);
    const first=currentPages.slice(0,currentPages.indexOf(page)).reduce((count,item)=>count+item.fields.length,1);
    const last=first+page.fields.length-1;
    const position=first===last?first:`${first}–${last}`;
    return `第 ${position} 题 / 共 ${all.length} 题 · 已完成 ${percent}%`;
  }
  const topicLabels=['饮食资源','肠道运行','生活方式','复核与生成'];
  function topicNavigation(answers,page) {
    return `<nav class="questionnaire-topic-nav" aria-label="问卷主题">
      <span id="questionnaire-answer-progress" class="questionnaire-progress-copy" aria-live="polite">${answerProgress(answers,page)}</span>
      <input type="range" min="0" max="${stages.length-1}" step="1" value="${page.index}" data-topic-slider
        aria-label="跳到问卷主题" aria-valuetext="${stages[page.index].title}" aria-describedby="questionnaire-answer-progress"
        style="--topic-position:${page.index/(stages.length-1)*100}%">
      <div class="questionnaire-topics">${stages.map((stage,index)=>`<button type="button" data-topic="${index}"
        aria-label="${stage.title}"${index===page.index?' aria-current="step"':''}>${topicLabels[index]}</button>`).join('')}</div>
    </nav>`;
  }
  function showTopicPosition(slider) {
    const target=Number(slider.value);
    slider.style.setProperty('--topic-position', target/(stages.length-1)*100+'%');
    slider.setAttribute('aria-valuetext',stages[target].title);
  }
  function review(answers) {
    return '<ul class="questionnaire-review">'+stages.slice(0,-1).map((stage,index)=>{
      const fields=stage.pages.flat();
      const count=fields.filter(field=>hasAnswer(answers,field)).length;
      return `<li><span><b>${stage.title}</b><small>已回答 ${count} / ${fields.length} 题</small></span>
        <button type="button" data-review-stage="${index}" aria-label="检查${stage.title}">检查</button></li>`;
    }).join('')+'</ul>';
  }
  function evidenceCard(id,print) {
    const study=microbiomeEvidence.studies[id];
    const url=study.pmid?`https://pubmed.ncbi.nlm.nih.gov/${study.pmid}/`:`https://doi.org/${study.doi}`;
    const metrics=study.metrics?`<dl class="microbiome-metrics">${study.metrics.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`:'';
    const citation=`<a href="${url}" target="_blank" rel="noopener noreferrer">${study.title}</a>`;
    return `<div class="microbiome-study"><p>${study.result}</p>
      <small>${[study.journal,study.year,study.design,study.sample].filter(Boolean).join(' · ')}</small>
      ${print?`<small>${citation}</small>${metrics}`:`<details class="microbiome-reference"><summary>论文原文${metrics?'和研究数据':''}</summary>
        <small>${citation}</small>${metrics}</details>`}</div>`;
  }
  const researchNote='解读依据你的问卷和人群研究。';
  function insight(item,print=false) {
    const title=escape(item.title);
    const takeaway=`<span class="microbiome-takeaway${item.urgent?' microbiome-urgent':''}">${escape(item.meaning)}</span>`;
    const trail=item.path ? `<figure class="microbiome-path"><figcaption>过程示意</figcaption><ol>${microbiomeEvidence.paths[item.path].map(step=>'<li>'+step+'</li>').join('')}</ol></figure>` : '';
    const header=print?`<h3>${title}</h3><p>${takeaway}</p>`:`<summary><strong>${title}</strong>${takeaway}</summary>`;
    const terms=item.taxa.length?`<dl class="microbiome-taxa">${item.taxa.map(name=>`<div><dt><i>${name}</i></dt><dd>${microbiomeEvidence.taxa[name]}</dd></div>`).join('')}</dl>`:'';
    return `<${print?'article':'details'} class="microbiome-insight">${header}
      <div class="microbiome-insight-body"><h4>你的记录</h4><p>${item.facts.map(escape).join('；')}</p>
      <h4>研究发现</h4>${item.studies.map(id=>evidenceCard(id,print)).join('')}
      ${trail}${terms?(print?'<h4>研究涉及的细菌</h4>'+terms:`<details class="microbiome-reference"><summary>研究涉及的细菌</summary>${terms}</details>`):''}</div></${print?'article':'details'}>`;
  }
  function observations(answers) {
    const groups=microbiomeRules.analyse(answers);
    if(!groups.single.length&&!groups.combined.length) return '';
    const group=(title,items)=>items.length?`<section><h3>${title} <small>${items.length} 项</small></h3>${items.map(item=>insight(item)).join('')}</section>`:'';
    return `<section class="questionnaire-observations"><h2>个人微生态关联分析</h2><p>${researchNote}</p>
      ${group('多项回答一起看',groups.combined)}${group('按单项回答看',groups.single)}</section>`;
  }
  function printableInsights(answers) {
    const {combined,single}=microbiomeRules.analyse(answers);
    return [...combined,...single].map(item=>insight(item,true));
  }
  return {visiblePages,pageList,question,body,answerProgress,topicNavigation,showTopicPosition,introduction,observations,review,printableInsights,lifestyleHeading,weekStatus};
})();
