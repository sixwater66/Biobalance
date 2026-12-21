const ecologyData = (() => {
  const frequency = ['不摄入', '偶尔', '每周数次', '几乎每天'];
  const frequencyLabels = ['0 次／周 · 不摄入','1 次／周','2–4 次／周','5–7 次／周'];
  const choice = (key, label, options, extra = {}) => ({ key, label, options, ...extra });
  const number = (key, label, min, max, step = 1) => ({ key, label, type: 'number', min, max, step });
  const text = (key, label) => ({ key, label, type: 'text' });
  const foods = [
    ['coffee','咖啡豆','咖啡类','绿原酸、咖啡因','部分咖啡多酚可到达结肠并被微生物转化。','观察研究发现它与部分微生物及其代谢活动有关，个体结果会不同。','黑咖啡（咖啡因、绿原酸）、拿铁（咖啡多酚、乳成分）','黑咖啡、拿铁'],
    ['greens','生菜叶','蔬菜类','膳食纤维、植物化合物','部分纤维进入结肠后可被微生物利用。','可提供发酵底物，部分纤维发酵会生成短链脂肪酸。','西兰花（膳食纤维、植物化合物）、菠菜（膳食纤维、多酚）、胡萝卜（膳食纤维、果胶）、洋葱（菊粉、果聚糖）、芦笋（菊粉、膳食纤维）','西兰花、菠菜、胡萝卜、洋葱、芦笋'],
    ['lemon','柠檬片','水果类','果胶、柑橘黄酮','部分果胶及多酚可参与肠道微生物代谢。','果胶可提供潜在发酵底物，实际摄入取决于食用部位与份量。','苹果（果胶、多酚）、蓝莓（花青素、多酚）、香蕉（尤其未成熟时含抗性淀粉）、猕猴桃（膳食纤维、多酚）、梨（果胶、山梨醇）','苹果、蓝莓、香蕉、猕猴桃、梨'],
    ['salmon','三文鱼','蛋白质类','蛋白质、Omega-3 脂肪酸','少量未被消化吸收的蛋白质可进入结肠并参与蛋白质发酵。','涉及蛋白质发酵及脂质相关代谢。','鸡蛋（蛋白质、脂质）、三文鱼（蛋白质、Omega-3）、鸡胸肉（蛋白质）、牛肉（蛋白质、氨基酸）、猪肉（蛋白质、脂质）','鸡蛋、三文鱼、鸡胸肉、牛肉、猪肉'],
    ['avocado','牛油果','油脂类','单不饱和脂肪酸、膳食纤维','部分纤维可被发酵。膳食脂肪与胆汁分泌相关。','涉及纤维发酵和胆汁酸代谢，各类油脂的影响可能不同。','橄榄油（单不饱和脂肪酸、多酚）、黄油（饱和脂肪酸）、椰子油（中链及饱和脂肪酸）、芝麻油（不饱和脂肪酸、芝麻素）','橄榄油、牛油果、黄油、椰子油、芝麻油'],
    ['burger','汉堡','超加工食品类','精制淀粉、脂肪、蛋白质，具体随配方而异','饮食组成和加工方式可能改变肠道微生物接触的资源。','需要结合整体饮食判断。NOVA 分类考虑配方及加工目的。','薯片（油脂、盐、加工方式）、夹心饼干（添加糖、精制淀粉）、方便面（精制淀粉、脂肪、钠）、火腿肠（加工肉类、添加剂）、含糖早餐谷物（添加糖、精制谷物）','薯片、夹心饼干、方便面、火腿肠、汉堡'],
    ['yogurt','酸奶','益生菌类','发酵代谢物、部分产品含活菌','部分活菌可能暂时通过消化道，并与原有微生态发生相互作用。','取决于菌株和产品工艺，需查看产品信息以确认活菌。','原味酸奶（乳酸菌、发酵代谢物）、开菲尔（多种发酵微生物）','酸奶、康普茶、发酵乳、乳酪'],
    ['oats','燕麦','全谷物类','β-葡聚糖','部分肠道微生物可以利用燕麦中的可溶性纤维。','纤维发酵可能支持短链脂肪酸生成。','大麦（β-葡聚糖）、糙米（膳食纤维、抗性淀粉）、藜麦（膳食纤维）、全麦面包（膳食纤维、阿拉伯木聚糖）','燕麦、大麦、糙米、藜麦、全麦面包'],
    ['soy','黄豆','豆类','大豆低聚糖、膳食纤维','部分低聚糖可由结肠微生物发酵。','发酵可以产生短链脂肪酸及气体。','鹰嘴豆（棉子糖、水苏糖）、红豆（膳食纤维、抗性淀粉）、扁豆（低聚糖、膳食纤维）、豌豆（抗性淀粉、膳食纤维）','黄豆、鹰嘴豆、红豆、扁豆、豌豆'],
    ['walnut','核桃','坚果类','多酚、膳食纤维、不饱和脂肪酸','部分纤维与多酚可参与微生物代谢。','可能影响可发酵底物和多酚代谢物的供应。','杏仁（膳食纤维、脂质）、开心果（膳食纤维、多酚）、奇亚籽（可溶性膳食纤维）、亚麻籽（木酚素、膳食纤维）','核桃、杏仁、开心果、奇亚籽、亚麻籽'],
    ['kimchi','泡菜','发酵食品类','发酵代谢物、部分产品含活菌','发酵产物与活菌可能和原有肠道微生态相互作用。','具体影响随产品、工艺及饮食背景而变。发酵食品与益生菌产品的判定标准不同。','德式酸菜（乳酸菌、发酵代谢物）、纳豆（纳豆芽孢杆菌、发酵代谢物）','泡菜、酸菜、纳豆'],
    ['tea','绿茶','茶类','茶多酚、儿茶素','部分茶多酚可在结肠被微生物转化。','可能产生不同的多酚代谢物，取决于个体及摄入背景。','红茶（茶黄素、茶红素）、乌龙茶（茶多酚）','绿茶、红茶、乌龙茶'],
    ['beer','啤酒','酒精饮品类','乙醇、麦芽来源成分','长期大量饮酒可能影响肠道屏障及微生态。','重点考虑饮酒频率和饮酒量。多酚的存在不足以判断酒精饮品对菌群有益。','红葡萄酒（乙醇、多酚）、白葡萄酒（乙醇、有机酸）、白酒和烈性蒸馏酒（乙醇）','啤酒、红葡萄酒、白酒']
  ].map(([id,name,category,components,relation,effect,examples,representativeFoods]) => ({id,name,category,components,relation,effect,examples,representativeFoods}));
  const capsule = {id:'capsule',name:'蓝白胶囊',category:'抗生素使用记录',components:'问卷中的近三个月抗生素使用记录',
    relation:'抗生素可能减少敏感微生物，并改变微生物之间对资源的竞争。',
    effect:'生态恢复因药物、用药时间及个体而异，画像无法推测恢复程度。'};
  const warningOptions = ['便血','黑便','严重腹痛','持续呕吐','不明原因体重下降'];
  const symptoms = [
    ['bloat','腹胀','腹部发胀或有气体撑开的感觉。'],
    ['full','饭后饱胀','吃完饭后，上腹有较明显的饱满感。'],
    ['pain','腹痛','腹部出现疼痛，你可以标记最明显的位置。'],
    ['noise','肠鸣','察觉到肚子里发出咕噜声。'],
    ['reflux','反酸、烧心','酸味液体上涌，或胸口、上腹有烧灼感。'],
    ['nausea','恶心','感觉想吐，实际不一定会呕吐。'],
    ['strain','排便用力','排便时需要比平常更明显地用力。'],
    ['incomplete','排便不尽','排便后仍感觉没有排完。']
  ].map(([key,label,description])=>({key,label,description}));
  const regions = ['左上腹','上腹','右上腹','左侧腹','中腹','右侧腹','左下腹','下腹','右下腹'];
  const bowel = ['0 次','1–2 次','3–6 次','7–14 次','15–20 次','21 次或以上','不确定'];
  const bristol = ['1 · 干硬颗粒状','2 · 较硬且凹凸','3 · 表面有裂纹','4 · 光滑柔软成形','5 · 柔软且边缘清晰','6 · 糊状','7 · 水样'];
  const stoolDetails = ['分散的坚硬小块','腊肠状，表面凹凸成块','腊肠状，表面有裂纹','光滑、柔软的腊肠状或蛇状','边缘清晰的柔软小块','边缘不整齐的松散糊块','水样，无固体块'];
  const weekdays = ['周一','周二','周三','周四','周五','周六','周日'];
  const noWeekUse = '上周没有';
  const week = (key,label) => choice(key,label,[...weekdays,noWeekUse],{type:'multi',layout:'week'});
  const supplement = ['未使用','每周 1 次','每周 2–4 次','每周 5–7 次','正在使用，频率不确定','不确定'];
  const antibiotics = ['没有','一个月内使用过','1–3 个月内使用过','正在使用','不确定'];
  const antibioticLabels = ['未使用','过去 30 天内使用','31–90 天内使用','目前正在使用','不确定'];
  const antibioticUsed = value => antibiotics.slice(1,4).includes(value);
  const otherDrugUsed = value => ['正在使用','近期使用过'].includes(value);
  const slider = (key,label,min,max,step,unit,start) => ({...number(key,label,min,max,step),layout:'slider',unit,start});
  const scene = (key,label,options,extra) => choice(key,label,options,{layout:'scene',...extra});
  const dietLayouts = {
    coffee: { style:'cups', items:['少于 1 杯','1 杯','2 杯','3 杯及以上'] },
    greens: { style:'week' },
    lemon: { style:'week' },
    salmon: { style:'meals', sources:['蛋类','鱼类','禽肉','红肉','豆制品','奶制品'] },
    avocado: { style:'portion', prompt:'吃这些油脂时，一次大约多少？', items:['少于 1 茶匙','约 1 茶匙','约 1 汤匙','2 汤匙及以上'] },
    burger: { style:'range' },
    yogurt: { style:'types', icons:['🥛','🍵','🥛','🧀'] },
    oats: { style:'range' },
    soy: { style:'meals' },
    walnut: { style:'portion', prompt:'吃坚果或种子时，一次大约多少？', items:['少于半把','约半把','约一把','两把及以上'] },
    kimchi: { style:'types', icons:['🥬','🥬','🫘'] },
    tea: { style:'cups', items:['少于 1 杯','1 杯','2 杯','3 杯及以上'] },
    beer: { style:'range' }
  };
  const dietFields = foods.map(food => choice('diet-' + food.id,food.category,frequency,{
    food, diary:dietLayouts[food.id], labels:frequencyLabels,
    follow: food.id === 'greens' ? [number('vegetables','通常一天吃几种蔬菜？（选填）',0,100)] :
      food.id === 'lemon' ? [number('fruit','通常一天吃几种水果？（选填）',0,100)] : []
  }));
  const stages = [
    {title:'认识身体',subtitle:'选择你愿意分享的身体信息。',pages:[
      [slider('age','年龄',1,120,1,'岁',25),choice('sex','生理性别（选填）',['男','女','其他／不愿透露'])],
      [slider('height','身高',40,250,.1,'cm',165),slider('weight','体重',2,400,.1,'kg',60)],
      [choice('conditions','既往胃肠道或代谢相关疾病（选填）',['无','胃肠道相关疾病','代谢相关疾病','其他／不确定'],{type:'multi',follow:[text('conditionNote','补充说明（选填）')],showFollow:value=>value?.some(answer=>answer !== '无')})]
    ]},
    {title:'肠道运行',subtitle:'回顾过去 7 天的情况。',pages:[
      [choice('bowel7','过去 7 天内，你一共排便多少次？',bowel),choice('bristol','最接近哪一种粪便形态？',bristol,{layout:'stool',labels:stoolDetails})],
      [{key:'symptomDays',label:'过去 7 天的腹部感受',layout:'body'}],
      [choice('warning','过去 7 天内出现过以下情况吗？',[...warningOptions,'以上均无','不确定'],{type:'multi',warning:true})]
    ]},
    {title:'饮食资源',subtitle:'回想上一个完整的星期，选出吃过的日子。',pages:dietFields.map(field=>[field])},
    {title:'生活方式与外部干预',subtitle:'记录用药、补充剂及这段时间的生活方式。',pages:[
      [scene('antibiotic','过去 90 天内使用过抗生素吗？',antibiotics,{labels:antibioticLabels,showFollow:antibioticUsed,follow:[week('antibioticWeek','上周哪几天使用了抗生素？（选填）'),text('antibioticWhen','用药时间（选填）'),text('antibioticName','药物名称（选填）')]})],
      [choice('probiotic','目前益生菌补充剂的使用频率',supplement,{layout:'frequency',follow:[text('probioticName','补充剂名称（选填）')],showFollow:value=>supplement.slice(1,5).includes(value)})],
      [scene('prebiotic','目前益生元补充剂的使用频率',supplement)],
      [scene('otherDrug','过去 90 天内使用过其他药物吗？',['无','正在使用','近期使用过','不确定'],{labels:['未使用','正在使用','过去 90 天使用过，目前未用','不确定'],showFollow:otherDrugUsed,follow:[choice('otherDrugWeekDays','上周有几天用了其他药物？（选填）',Array.from({length:8},(_,i)=>i+' 天'),{layout:'day-count'}),text('otherDrugName','药物名称（选填）')]})],
      [scene('smoking','过去 30 天的吸烟情况',['从未吸烟','曾经吸烟，过去 30 天未吸','过去 30 天吸烟 1–29 天','过去 30 天每天吸烟','不愿透露'],{follow:[
          {...week('smokingWeek','上周哪几天吸过烟？（选填）'),when:value=>value.startsWith('过去 30 天')},
          {...number('cigarettesPerDay','近期吸烟日平均支数（选填）',1,100),when:value=>value.startsWith('过去 30 天')},
          number('smokingYears','累计吸烟年数（选填）',0,100,.1)
        ],showFollow:value=>value && (value.startsWith('过去 30 天') || value.startsWith('曾经吸烟'))})],
      [slider('sleep','过去 7 天平均每晚睡眠时长',0,24,.1,'小时',7),choice('routine','过去 7 天有几天入睡时间与平时相差超过 1 小时？',['0 天','1–2 天','3–4 天','5–7 天','不确定'])],
      [choice('exercise','过去 7 天进行至少 20 分钟运动几次？',['0 次','1–2 次','3–4 次','5 次及以上','不确定']),choice('pressure','过去 7 天压力感受（选填）',['较低','适中','较高','不愿透露'])]
    ]},
    {title:'复核与生成',subtitle:'核对这次记录，再生成你的肠道生态画像。',pages:[[]]}
  ];
  for(const stage of stages) stage.fields=stage.pages.flat().flatMap(field=>[field,...(field.follow??[])]);
  return { stages, foods, capsule, frequency, frequencyLabels, weekdays, noWeekUse, warningOptions, symptoms, regions, stoolDetails, antibioticUsed, otherDrugUsed };
})();
