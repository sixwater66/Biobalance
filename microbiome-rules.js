const microbiomeRules = (() => {
  const {foods}=ecologyData;
  const {dietCount,labelValue,alcoholKey}=questionnaireRules;
  const tags={
    bristol:'Bristol 形态',antibiotic:'过去 90 天抗生素',gutSymptoms:'近期感受',warning:'警示信号',conditions:'既往确诊',
    probiotic:'益生菌补充剂',prebiotic:'益生元补充剂',smoking:'吸烟',
    antibioticWeek:'上周抗生素使用日',
    smokingYears:'累计吸烟年数',drinking:'过去 28 天饮酒（旧记录）',
    drinkingDays:'过去 28 天饮酒天数',sleep:'平均每晚睡眠',exercise:'过去 7 天运动',routine:'入睡时间变化'
  };
  const unknown=['','不确定','不愿透露','偶尔','经常','很少'];
  const known=(a,key)=>a[key]!=null&&!unknown.includes(a[key]);
  const positive=(a,ids)=>ids.filter(id=>dietCount(a,id)>0);
  const foodKeys=ids=>ids.map(id=>'diet-'+id);
  const unit={sleep:' 小时', drinkingDays:' 天',smokingYears:' 年'};
  function found(a,key) {
    if(!key.startsWith('diet-')) return known(a,key);
    return dietCount(a,key.slice(5))>=0;
  }
  function fact(a,key) {
    if(key.startsWith('diet-')){
      const id=key.slice(5);
      return foods.find(food=>food.id===id).category+'：'+labelValue(key,a[key],a);
    }
    const value=labelValue(key,a[key]);
    return tags[key]+'：'+(Array.isArray(value)?value.join('、'):value)+(unit[key]??'');
  }
  const contexts=['greens','lemon','oats','soy'];
  const smokingStates = ['过去 30 天吸烟 1–29 天','过去 30 天每天吸烟'];
  function stoolMeaning(value) {
    const type=Number(value?.[0]);
    if(type<=2) return '大便偏干硬，排出时可能更费力。水分较少、在大肠停留较久，都可能让大便变硬。';
    if(type>=6) return '大便偏稀，通常含水量较高。肠道移动较快、分泌较多或水分吸收较少，都可能让大便变稀。';
    return '你记录的是成形或柔软的大便。形态可以看出大便软硬，是观察排便变化的一个线索。';
  }
  function analyse(a) {
    const groups={single:[],combined:[]};
    const alcohol=alcoholKey(a);
    const alcoholFacts=alcohol==='diet-beer'?[alcohol]:[alcohol,'drinkingDays'];
    const noAlcohol=alcohol==='diet-beer'?dietCount(a,'beer')===0:a.drinking==='0 天';
    const fiber=positive(a,contexts);
    const ferment=positive(a,['yogurt','kimchi']);
    const meal=foodKeys(fiber);
    const fermented=foodKeys(ferment);
    const fibreTaxa=['Bifidobacterium','Lactobacillus','Bacteroides','Faecalibacterium','Roseburia'];
    const stoolTaxa=['Akkermansia','Methanobrevibacter','Alistipes'];
    const smokingTaxa=['Prevotella','Veillonellaceae','Lachnospira','Desulfovibrio'];
    const moveTaxa=['Akkermansia','Faecalibacterium','Veillonella','Roseburia'];
    const add=(group,title,keys,meaning,studies,taxa=[],path,urgent=false)=>{
      const facts=keys.filter(key=>found(a,key)).map(key=>fact(a,key));
      if(facts.length) groups[group].push({title,facts,meaning,studies,taxa,path,urgent});
    };
    const single=(...values)=>add('single',...values);
    const mix=(...values)=>add('combined',...values);
    if(known(a,'bristol')) single('大便软硬与肠道运行',['bristol'],
      stoolMeaning(a.bristol),['stool','transit'],stoolTaxa,'stool');

    const clueBook=questionnaireKnowledge.gutClues;
    const plainClues={
      '排便用力':'大便偏硬，或排便时肌肉配合不顺，都可能让你更费力。',
      '排便不尽':'直肠对大便的感觉和排便时肌肉的配合，都可能影响「还有没有排完」的感觉。',
      '腹胀':'肠道发酵会产生气体。有些人对气体更敏感，更容易感觉肚子胀。',
      '肠鸣':'肠道推动食物、气体和液体时会发出声音。',
      '腹痛':'肠道牵拉或对蠕动较敏感时，可能感觉疼痛。',
      '饭后饱胀':'吃得多、胃排空较慢，或胃对进食后的扩张比较敏感，都可能让人饭后觉得撑。',
      '反酸、烧心':'胃里的内容物向上回到食管，可能引起酸味或胸口灼热。',
      '恶心':'胃排空、消化道刺激和其他身体变化，都可能引起想吐的感觉。',
      '胃食管反流病':'胃里的内容物反复回到食管，容易引起烧心或反酸。',
      '肠易激综合征':'肠道和大脑之间的信号会影响腹痛和排便；饮食、压力及肠道蠕动都可能影响感受。',
      '炎症性肠病':'肠道炎症可能伴随腹痛或排便变化。研究还观察到发作期的肠道细菌及其产生的物质发生变化。',
      '2 型糖尿病':'身体对胰岛素的反应变弱时，血糖更难控制。研究也发现患者肠道中的一些细菌和物质有差别。',
      '便血':'便血可能是消化道出血的信号。',
      '黑便':'像柏油一样的黑便可能是消化道出血的信号。',
      '严重腹痛':'严重腹痛需要及时评估。',
      '持续呕吐':'持续呕吐会增加脱水和体内盐分失衡的风险。',
      '不明原因体重下降':'非计划的体重下降可能与吃得少、吸收不良或身体消耗增加有关。'
    };
    for(const [key,title] of [
      ['gutSymptoms','腹部和排便感受'],
      ['conditions','已确诊疾病会影响什么'],
      ['warning','需要及时就医的信号']
    ]) {
      const selected=(Array.isArray(a[key])?a[key]:[]).filter(label=>Object.hasOwn(clueBook,label));
      if(!selected.length) continue;
      const studies=[...new Set(selected.map(label=>clueBook[label][1]))];
      const urgent=key==='warning';
      const care=urgent?'请尽快就医。若大量出血、剧痛、晕厥或无法饮水，请及时寻求急诊帮助。':'';
      single(title,[key],selected.map(label=>plainClues[label]).join('')+care,studies,[],undefined,urgent);
    }
    if(fiber.length) single('膳食纤维如何影响肠道',meal,
      '你记录了 '+fiber.length+' 类植物食物。肠道细菌能利用部分膳食纤维，产生丁酸等物质，供结肠内壁细胞使用。',
      ['fiber'],fibreTaxa,'fiber');
    if(ferment.length) single('发酵食品与肠道细菌',fermented,
      '你记录了 '+ferment.length+' 类发酵食品。这些食物在发酵时会产生乳酸等物质；部分产品也带有活菌。',
      ['fermented'],['Lactobacillus'],'fermented');
    if(known(a,'probiotic')||known(a,'prebiotic')) single('益生菌和益生元各是什么',['probiotic','prebiotic'],
      '益生菌产品提供特定的活微生物。益生元是一类能被某些肠道微生物当作养分的成分。',
      ['prebiotic'],[],'fermented');
    if(known(a,'antibiotic')) single('抗生素对肠道细菌的影响',['antibiotic',...(ecologyData.antibioticUsed(a.antibiotic)?['antibioticWeek']:[])],
      '抗生素在治疗感染时，也可能影响肠道细菌。用药种类和疗程会影响哪些细菌受到影响，以及药后恢复的时间。',
      ['antibiotic']);
    if(known(a,'smoking')) {
      const ever=smokingStates.includes(a.smoking)||a.smoking?.startsWith('曾经吸烟');
      single('吸烟与反酸、血糖和肠道细菌',['smoking',...(ever?['smokingYears']:[])],
        '吸烟与更常见的反酸、较高的 2 型糖尿病风险和肠道细菌组成差异有关。吸烟年数记录了接触烟草的时间。',
        ['tobaccoReview','reflux','smokingMetabolism'],smokingTaxa,'smoke');
    }
    if(found(a,alcohol)) single('饮酒与肠道细菌产生的物质',alcoholFacts,
      (noAlcohol?'你记录了这段时间没有饮酒。':'你记录了饮酒的频率。')+
      '一项健康男性研究观察到，饮酒习惯与粪便中部分由肠道细菌产生的脂肪酸含量有关。',
      ['alcohol']);
    if(known(a,'sleep')) single('睡眠与肠道细菌',['sleep','routine'],
      '睡得多久、夜里醒得多不多和入睡时间是否规律，是睡眠的不同方面。小型研究发现，睡眠情况与肠道细菌的种类数量有关。',
      ['sleep']);
    if(known(a,'exercise')) single('运动与肠道细菌',['exercise'],
      '研究在部分运动人群中发现了肠道细菌组成的差别，包括一些能产生丁酸的细菌。丁酸可为结肠内壁细胞提供能量。',
      ['activity'],moveTaxa);
    if(dietCount(a,'burger')>=0) single('超加工食品与能量摄入',['diet-burger'],
      '有一项住院试验发现，人们吃超加工饮食时平均吃进更多能量。食品种类、每次份量以及一餐中的搭配，都关系到总能量摄入。',
      ['processed']);
    if(known(a,'bristol')&&fiber.length) mix('大便形态与膳食纤维',['bristol',...meal],stoolMeaning(a.bristol)+
      '部分植物纤维能被肠道细菌利用，也会影响大便的水分和体积。',
      ['transit','fiber'],[...stoolTaxa,'Bifidobacterium'],'stool');
    if(fiber.length>=2) mix('蔬菜、水果、全谷物与豆类',foodKeys(contexts),
      '你记录了 '+fiber.length+' 类植物来源。它们提供不同种类的纤维，有些能被肠道细菌利用，有些能帮助增加大便体积。',
      ['fiber'],fibreTaxa,'fiber');
    if(ferment.length&&(known(a,'probiotic')||known(a,'prebiotic'))) mix('发酵食品与补充剂',[...fermented,'probiotic','prebiotic'],
      '发酵食品可能带来乳酸等发酵产物；益生菌补充剂提供特定活菌，益生元补充剂提供某些肠道微生物能利用的养分。',
      ['fermented','prebiotic'],['Lactobacillus','Bifidobacterium'],'fermented');
    if(ecologyData.antibioticUsed(a.antibiotic)&&known(a,'probiotic'))
      mix('抗生素使用与益生菌补充记录',['antibiotic','probiotic'],
        '抗生素可能改变肠道细菌的组成。看用药后发生了什么时，用药种类、停药时间和补充剂使用时间都是有用的背景。',
        ['antibiotic','prebiotic']);
    if(known(a,'smoking')&&found(a,alcohol)) mix('吸烟和饮酒与肠道',['smoking',...alcoholFacts],
      '烟草和酒精是两种不同的身体暴露。研究发现，它们分别与肠道细菌的组成及细菌产生的部分物质有关。',
      ['tobacco','alcohol'],smokingTaxa,'smoke');
    if(known(a,'sleep')&&known(a,'exercise')) mix('睡眠、运动与肠道',['sleep','routine','exercise','smoking',alcohol],
      '睡眠和运动是日常作息的两个方面。研究中，不同作息和活动习惯的人，肠道细菌的种类和组成有时也不同。',
      ['sleep','activity'],moveTaxa);
    if(dietCount(a,'burger')>=0&&fiber.length) mix('超加工食品与植物纤维',['diet-burger',...meal],
      '超加工饮食研究关注人吃进多少能量；纤维研究关注肠道细菌可以利用哪些养分。你的饮食记录提供了这两方面的信息。',
      ['processed','fiber'],fibreTaxa,'fiber');
    return groups;
  }
  return { analyse };
})();
