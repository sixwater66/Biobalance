const microbiomeRules = (() => {
  const {foods}=ecologyData;
  const {dietCount,labelValue,alcoholKey}=questionnaireRules;
  const tags={
    bowel7:'过去 7 天排便次数',bristol:'Bristol 形态',antibiotic:'过去 90 天抗生素',otherDrug:'其他药物',
    probiotic:'益生菌补充剂',prebiotic:'益生元补充剂',smoking:'吸烟',smokingDays:'过去 30 天吸烟天数（旧记录）',smokingWeek:'上周吸烟日',
    antibioticWeek:'上周抗生素使用日',otherDrugWeekDays:'上周其他药物使用天数',
    cigarettesPerDay:'吸烟日平均支数',smokingYears:'累计吸烟年数',drinking:'过去 28 天饮酒（旧记录）',
    drinkingDays:'过去 28 天饮酒天数',sleep:'平均每晚睡眠',exercise:'过去 7 天运动',routine:'入睡时间变化'
  };
  const unknown=['','不确定','不愿透露','偶尔','经常','很少'];
  const known=(a,key)=>a[key]!=null&&!unknown.includes(a[key]);
  const positive=(a,ids)=>ids.filter(id=>dietCount(a,id)>0);
  const foodKeys=ids=>ids.map(id=>'diet-'+id);
  const unit={sleep:' 小时', smokingDays:' 天',drinkingDays:' 天',cigarettesPerDay:' 支',smokingYears:' 年'};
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
    if(type<=2) return '你记录了偏干硬的形态，含水量较低及较慢转运是值得区分的解释。';
    if(type>=6) return '你记录了糊状或水样形态，可作为含水量较高的线索；分泌、吸收和转运都可能参与。';
    return '你记录的是成形或柔软形态，其中 4 型为光滑柔软成形便。单次分型无法测得结肠转运时间。';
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
    const add=(group,title,keys,taxa,process,meaning,boundary,verify,studies,path)=>{
      const facts=keys.filter(key=>found(a,key)).map(key=>fact(a,key));
      if(!facts.length) return;
      groups[group].push({title,facts,taxa,process,meaning,boundary,verify,studies,path});
    };
    const single=(...values)=>add('single',...values);
    const mix=(...values)=>add('combined',...values);
    if(known(a,'bristol')) single('粪便形态与结肠转运',['bristol'],stoolTaxa,
      '含水量和结肠驻留时间可影响底物利用。人群研究还观察到富氢环境与产甲烷古菌相关的代谢，以及蛋白质来源代谢产物谱。',
      stoolMeaning(a.bristol),'不同粪便类型没有固定的菌群指纹；问卷无法区分含水量及转运的各自作用。',
      '连续记录多天形态；结肠转运时间需独立测量，微生物组成和代谢物分别需要检测。',['stool','transit'],'stool');
    if(known(a,'bowel7')) single('排便次数与环境背景',['bowel7','bristol'],[],
      '次数与形态提供不同线索，两者都不能替代转运测量。',
      a.bowel7==='7–14 次'?'记录相当于一周平均每天约 1–2 次；这一档无法判断每天是否均匀分布。':'这个次数区间描述了过去一周的排便总量，可与同期形态和时间分布一起解释。',
      '次数本身没有可靠的菌属升降指向。','记录排便时间和形态，必要时分别测量转运。',['transit']);
    if(fiber.length) single('膳食纤维与短链脂肪酸代谢',meal,fibreTaxa,
      '纤维与抗性淀粉可能被菌群发酵。乙酸、丙酸和丁酸涉及不同利用和交叉供养路径。',
      '记录覆盖 '+fiber.length+' 类植物来源，提供了比较发酵底物种类的线索。','记录的天数无法换算成摄入次数；每次份量、纤维克数及实际消化量未知，不能把纤维干预组结果当成个人菌群或丁酸水平。',
      '若要检验，可先记份量与食物类型，再配合粪便微生物和代谢物检测。',['fiber'],'fiber');
    if(ferment.length) single('发酵食品与菌群多样性',fermented,['Lactobacillus'],
      '产品可能同时提供短暂通过肠道的活菌及乳酸等发酵产物。','你记录了 '+ferment.length+' 类发酵来源；产品工艺和保存条件影响实际暴露。',
      '人群多样性变化并不能说明你的多样性，也不能证明外源菌长期定植。','如需比较产品，应先记录产品类别、活菌标识与摄入量。',['fermented'],'fermented');
    if(known(a,'probiotic')||known(a,'prebiotic')) single('补充剂的菌株与底物',['probiotic','prebiotic'],[],
      '益生菌通常指特定菌株制剂，益生元是可被宿主微生物选择性利用的底物。',
      '补充剂记录用于区分主动使用与明确未使用；饮食中的发酵食品单独计算。','没有产品菌株、成分和剂量时，无法归因于某种微生物功能。',
      '可查看产品标示的菌株、底物成分、用量和使用天数。',['prebiotic'],'fermented');
    if(known(a,'antibiotic')||known(a,'otherDrug')) single('药物暴露背景',['antibiotic',...(ecologyData.antibioticUsed(a.antibiotic)?['antibioticWeek']:[]),'otherDrug',...(ecologyData.otherDrugUsed(a.otherDrug)?['otherDrugWeekDays']:[])],[],
      '药物可能通过不同作用路径改变群落组成或选择压力，作用谱取决于具体药物。',
      ecologyData.antibioticUsed(a.antibiotic)?'你报告了近期抗生素使用；药物种类与距用药的时间会影响和研究结果比较。':'现有回答可说明记录时段中的用药背景；它不会补齐未答的药物信息。',
      '问卷不能确定是否已经变化、何时恢复，也不提供停药依据。','比较前后样本需要明确药物、疗程和用药指征。',['antibiotic','drugs']);
    if(known(a,'smoking')) {
      const current=smokingStates.includes(a.smoking);
      single('烟草暴露与肠道微生态',['smoking',...(current?[a.smokingWeek?'smokingWeek':'smokingDays','cigarettesPerDay']:[]),'smokingYears'],smokingTaxa,
        '候选路径包括活性氧应答和烟草成分处理；部分功能来自群落序列推测（机制假设）。',
        current?'你报告近期吸烟，可参考当前吸烟者的人群比较；可选支数与年数用于描述暴露量。':'你的记录没有表明近期吸烟。既往暴露与从未吸烟应分别解读。',
        '不同研究方向不一致，个体相对丰度、氧化应激和硫化氢水平未知。',
        '更充分的暴露记录以及粪便检测才有助于检验群落及代谢差异。',['tobaccoReview','tobacco'],'smoke');
    }
    if(found(a,alcohol)) single('饮酒记录与短链脂肪酸',alcoholFacts,[],
      '健康男性样本中，饮酒暴露与部分短链脂肪酸指标和菌群组成相关。',
      noAlcohol?'你明确记录在所问时段没有饮酒。这个时间窗口无法说明长期饮酒史。':'饮酒天数说明暴露频率；每次饮酒量和长期饮酒史尚未确定。',
      '没有个人代谢物数据，也不能把特定研究的男性结果外推到所有人。',
      '若要解释暴露，可记录每次饮用量；代谢物水平需实际测定。',['alcohol']);
    if(known(a,'sleep')) single('睡眠时长与菌群关联',['sleep','routine'],[],
      '人体研究使用睡眠效率与时长等测量，并比较粪便菌群多样性。',
      '你报告了过去一周的睡眠时长；规律性与睡眠效率是需要分开的变量。',
      '自述时长无法复刻活动记录，也不能判断菌群多样性或任何菌属。',
      '连续睡眠记录可区分时长、入睡时间波动和效率。',['sleep']);
    if(known(a,'exercise')) single('活动频率与微生物代谢',['exercise'],moveTaxa,
      '人体研究中部分活动模式与丁酸相关群落或乳酸利用微生物有关。',
      a.exercise==='3–4 次'?'按题目每次至少 20 分钟计算，该档的最低总量约为 60–80 分钟；实际时长及强度未知。':
      '运动记录描述最近七天的频次，无法得知长期训练持续时间或强度。',
      '观察到的群落差异不能估算你的丁酸或训练收益。','同时记录运动强度、实际时长和持续周数以比较研究条件。',['activity']);
    if(dietCount(a,'burger')>=0) single('超加工食品与整体饮食',['diet-burger'],[],
      '整体饮食组成与食物结构可能影响资源输入，所列随机试验主要测量能量摄入。',
      dietCount(a,'burger')===0?'这类食物明确记录为未摄入；不能从中推断其他类别或实际总能量。':'你的记录只反映摄入档位，不能换算为试验中超加工食品占餐比例。',
      '没有可靠依据从这一题给出特定菌群变化。','补充份量与配料记录；菌群关联需独立测量。',['processed']);
    if(known(a,'bristol')&&known(a,'bowel7')&&fiber.length) mix('排便形态、次数与纤维输入',['bristol','bowel7',...meal],[...stoolTaxa,'Bifidobacterium'],
      '结肠驻留时间与可用碳水底物分别影响发酵条件。两类研究分别观察了转运与纤维干预。',
      stoolMeaning(a.bristol)+' 同时记录到 '+fiber.length+' 类植物底物；可对照同一周的饮食与形态波动。',
      '三者在你的记录里并存，不代表纤维造成了该形态或存在交互效应。','有必要时并行记录份量、排便与转运指标，再配合代谢物检测。',['transit','fiber'],'stool');
    if(fiber.length>=2) mix('蔬菜、水果、全谷物与豆类',foodKeys(contexts),fibreTaxa,
      '常见来源包括果胶、β-葡聚糖和低聚糖；能被利用的程度因底物结构及微生物酶而异。',
      '你明确记录了 '+fiber.length+' 类有摄入的植物来源。可比较来源构成，而不能由频率相加得出纤维摄入量。',
      '未回答的类别不视为零摄入。来源多样性不能用来推定菌群多样性。',
      '记录实际品种及份量，比较底物构成而非给饮食打分。',['fiber'],'fiber');
    if(ferment.length&&(known(a,'probiotic')||known(a,'prebiotic'))) mix('发酵食品、益生菌与益生元',[...fermented,'probiotic','prebiotic'],['Lactobacillus','Bifidobacterium'],
      '食源发酵产物、特定补充菌株和益生元底物是三种不同暴露。',
      a.probiotic==='未使用'?'你有发酵来源记录，并明确没有使用益生菌补充剂。可将食物和补充剂来源分开讨论。':'你记录了发酵食品和至少一种补充剂状态，可分开比较来源或暴露。',
      '发酵食品试验无法说明这几项同时使用的净效应，也不能确认定植。',
      '核对食品处理方式与补充剂菌株、剂量或益生元成分。',['fermented','prebiotic'],'fermented');
    if(['antibiotic','probiotic','otherDrug'].filter(key=>known(a,key)).length>=2 &&
       (ecologyData.antibioticUsed(a.antibiotic)||ecologyData.otherDrugUsed(a.otherDrug)))
      mix('抗生素、益生菌与其他药物',['antibiotic','probiotic','otherDrug'],[],
        '药物暴露与补充剂分别影响解释背景；抗生素纵向研究比较了用药前后的群落变化。',
        '记录中至少有一种近期用药。比较其他变化时，优先区分用药、补充剂和症状出现时间。',
        '无法确立并用效应，也无法判断补充剂是否恢复了用药前的群落。','记录各暴露的起止日期，并在适合的研究或检测条件下比较样本。',['antibiotic','drugs']);
    if(known(a,'smoking')&&found(a,alcohol)) mix('吸烟与饮酒的共同背景',['smoking',...alcoholFacts],smokingTaxa,
      '烟草暴露和饮酒均可能与群落组成或短链脂肪酸指标相关，候选机制和测量结果需要区分。',
      (smokingStates.includes(a.smoking)&&!noAlcohol)?'两项近期暴露在记录里同时出现，比较研究时应区分各自频率与实际用量。':'这组记录可以区分两项行为；明确的零暴露只适用于所问时段。',
      '没有足够证据把两个效应相加，或估算你的菌群丰度。','分别记录暴露单位、用量和时间段，避免用其中一个替代另一个。',['tobacco','alcohol'],'smoke');
    if(known(a,'sleep')&&known(a,'exercise')) mix('睡眠、运动与生活节律',['sleep','routine','exercise','smoking',alcohol],moveTaxa,
      '睡眠和活动研究分别观察了菌群多样性或代谢相关群落，与行为节律及饮食也可能共同变化。',
      '你同时记录了睡眠时长和运动次数。可先比较规律性与活动剂量，再解释相关代谢线索。',
      '两个变量均为短时段自述，不能套用长期干预，也不能说明因果。','用连续日志区分时长、运动强度和时间变化。',['sleep','activity']);
    if(dietCount(a,'burger')>=0&&fiber.length) mix('超加工食物与膳食纤维输入',['diet-burger',...meal],fibreTaxa,
      '超加工饮食试验侧重能量摄入；独立的纤维研究检验发酵底物对群落和粪便丁酸的影响。',
      '你有这两类资源的记录，可以分别解读食品加工和植物底物，避免把二者当成同一指标。',
      '两类结果不能直接拼成某一菌群的方向，也不能按食玩数相消。','补记食物实际份量、配料与纤维摄入，再比较标明终点的研究。',['processed','fiber'],'fiber');
    return groups;
  }
  return { analyse };
})();
