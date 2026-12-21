const questionnaireKnowledge = (() => {
  const sources = [
    ['Bristol 粪便形态量表','https://pubmed.ncbi.nlm.nih.gov/27492648/'],
    ['GSRS 胃肠道症状评估','https://pubmed.ncbi.nlm.nih.gov/9481153/'],
    ['Rome IV 评价框架','https://theromefoundation.org/questionnaires/'],
    ['NIH 食物频率问卷（FFQ）','https://epi.grants.cancer.gov/dietary-assessment-primer/profiles/questionnaire/']
  ];
  const notes = {
    antibioticWeek:'记录上周实际用药日，帮助区分近期暴露。请遵循开药专业人士的用药安排。',
    otherDrugWeekDays:'记录上周的实际使用天数。不同药物的作用和时程不同，不能据此判断菌群变化。',
    smokingWeek:'记录上周实际吸烟日。同一天吸烟多次只算一天，可另外补充吸烟日平均支数。',
    age:'年龄是解释饮食和生活方式的背景变量。单凭年龄无法判断个人菌群组成或多样性。',
    sex:'生理性别可以作为研究中的背景变量，但个人饮食、用药及其他因素也需要一起考虑。',
    height:'身高可和体重一起计算 BMI。这个数值只描述身高与体重比例，无法反映体内菌群。',
    weight:'体重与身高用于计算描述性的 BMI。短期体重会受水分等影响，不能据此判断肠道状态。',
    conditions:'既往诊断有助于交代观察背景。问卷记录无法替代临床评估，也不会据此改变模拟档位。',
    conditionNote:'补充说明只帮助你回顾当时情况。个人病史仅保存在本次体验，公开扫码档案不会包含它。',
    bowel7:'记录一周的次数可以减少对「经常」的不同理解。排便次数仍需结合形态与个人平时情况解读。',
    symptomDays:'出现天数用于描述症状频率。不同部位的感受可能重叠，记录的位置与天数无法确定病因。',
    warning:'这些情况的原因需要结合临床评估。即使问卷没有记录警示症状，也不能用来排除疾病。',
    vegetables:'不同蔬菜含有结构不同的纤维和植物成分。种类记录可以补充频率，但无法估计实际摄入量。',
    fruit:'水果种类可以补充饮食背景。不同水果中的纤维和多酚不尽相同，研究通常结合整体饮食解释。',
    antibiotic:'抗生素可能影响肠道微生物。影响的方向和持续时间与药物、使用时间以及个体差异有关。',
    antibioticWhen:'记录用药时间能区分不同的暴露窗口。仅凭时间无法知道菌群是否发生变化或恢复。',
    antibioticName:'不同抗生素的作用范围并不相同。记下药名可以丰富背景记录，但不用于调整医嘱。',
    probiotic:'补充剂的研究通常针对特定菌株、剂量与使用场景。食用发酵食品和服用补充剂需要分别记录。',
    probioticName:'同类补充剂可能含不同的菌株或剂量。名称是个人背景记录，不能单独用于推断作用。',
    prebiotic:'益生元是能被宿主微生物选择性利用的底物。具体作用与所含成分、用量和个体差异有关。',
    otherDrug:'一些药物在研究中与微生物差异有关。用药指征、饮食变化及其他因素也可能共同影响结果。',
    otherDrugName:'药物名称可以帮助区分用药背景。问卷不会据此建议停药，也不会将该信息加入公开档案。',
    smoking:'吸烟研究通常结合暴露时间、饮食等因素分析。单次问卷记录无法说明个人菌群变化。',
    cigarettesPerDay:'平均支数描述吸烟日暴露强度，需与吸烟天数及累计年数一起看，无法推算个人菌群变化。',
    smokingYears:'累计年数用于交代长期暴露。若每日吸烟量随时间变化，不能直接把当前支数套用到整个时期。',
    smokingDays:'实际吸烟天数补充了暴露频率信息。天数与吸烟量不同，不能互相替代或推断个体影响。',
    drinking:'饮酒天数描述接触频率，无法说明每次饮酒量。相关研究通常会同时考虑量和整体生活方式。',
    drinkingDays:'具体天数可用来保留比区间更细的记录。观察不同饮酒背景时还需要考虑饮品与饮用量。',
    sleep:'睡眠时长是生活方式背景。肠道微生态相关研究往往同时考虑作息、进食时间和其他因素。',
    routine:'作息的变化可以丰富睡眠背景。单凭入睡时间变化无法得知个人肠道微生物是否发生改变。',
    exercise:'运动频率记录活动背景。研究通常还会考虑强度、持续时间和饮食，不能仅按次数判断变化。',
    pressure:'压力感受可能与生活节律及消化体验同时变化，单次自述不能说明它们之间的因果方向。'
  };
  function feedback(field,value) {
    if (value == null || value === '' || Array.isArray(value) && !value.length) return '';
    if (value === '不确定' || value === '不愿透露') return '已记录你的选择。分析会保留不确定的状态，不会把它当作没有相关行为。';
    if (field.food) {
      if(value===ecologyData.frequency[0]) return '这一类明确记录为不摄入。其他同类底物仍可能来自你记录的其他食物，未回答的类别会单独保留。';
      if(['greens','lemon','oats','soy'].includes(field.food.id)) return ({
        greens:'蔬菜提供结构不同的多糖。纤维干预研究发现双歧杆菌组间差异，但吃过的天数不等于纤维克数。',
        lemon:'部分水果提供果胶，可被菌群降解并参与发酵。水果种类和份量会改变底物构成。',
        oats:'部分全谷物提供 β-葡聚糖或抗性淀粉。它们可以进入结肠，参与短链脂肪酸相关发酵。',
        soy:'部分豆类含低聚糖。双歧杆菌等可利用部分低聚糖，代谢产物也可能被其他微生物利用。'
      })[field.food.id];
      if (['yogurt','kimchi'].includes(field.food.id)) return '发酵食品可能带来乳酸等产物。小型随机饮食研究观察到多样性变化，但无法归因于某种食品。';
      if (field.food.id==='burger') return '超加工饮食试验观察到能量摄入差异。这个结果不提供具体菌群升降，也无法由上周天数直接推算。';
      return field.food.relation+' 吃过的天数只描述接触频率，无法推算个人代谢量。';
    }
    if (field.layout === 'stool') {
      const type=Number(value[0]);
      const meaning=type<=2?'偏干硬可提供较低含水量的线索':type>=6?'糊状或水样可提供较高含水量的线索':'这是形态描述，不代表转运时间已测量';
      return 'Bristol '+type+' 型。'+meaning+'；Gut 的人体研究发现分型与菌群组成相关。';
    }
    if (field.key === 'antibiotic') return value==='没有'?'本次记录为过去 90 天未使用。这个时间窗口无法代表长期暴露或菌群状态。':
      '纵向人体研究发现某些抗生素可改变群落，恢复速度因药物与个体而异。可补充用药时间和药名。';
    if (field.key==='smoking') return value.startsWith('过去 30 天') ? '吸烟人群研究观察到 Prevotella 等类群差异；方向并不完全一致，不能套用到个人。':
      '既往与当前吸烟需要分开记录。队列比较的是人群菌群差异，无法据此判断你的菌群。';
    if (field.key==='drinking') return value==='0 天'?'零天是明确的近期记录，不能代表长期饮酒史或个人短链脂肪酸水平。':
      '部分人体研究观察到饮酒与粪便短链脂肪酸相关。天数记录暴露频率，不能替代饮用量。';
    if (field.key==='exercise') return '部分运动研究报告了丁酸相关微生物差异，但每周运动次数不足以确定训练强度或持续时间。';
    if (field.key==='sleep') return '小型人体研究观察到睡眠效率与菌群多样性相关。自述睡眠时长无法推算个人菌群。';
    if (field.key === 'symptomDays' && Number(value) === 0) return '你记录了这项感受在过去 7 天未出现。零天是明确回答，与尚未记录或不确定不同。';
    if (value === '不确定' || value === '不愿透露') return '已记录你的选择。组合观察会跳过无法确认的值，不会把它当作没有相关行为。';
    return notes[field.key] ?? '';
  }
  return { sources, feedback };
})();
