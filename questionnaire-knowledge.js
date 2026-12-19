const questionnaireKnowledge = (() => {
  const sources = [
    ['Bristol 粪便形态量表','https://pubmed.ncbi.nlm.nih.gov/27492648/'],
    ['GSRS 胃肠道症状评估','https://pubmed.ncbi.nlm.nih.gov/9481153/'],
    ['Rome IV 评价框架','https://theromefoundation.org/questionnaires/'],
    ['NIH 食物频率问卷（FFQ）','https://epi.grants.cancer.gov/dietary-assessment-primer/profiles/questionnaire/']
  ];
  const evidence = [
    ['膳食纤维与肠道微生物研究','https://doi.org/10.1016/j.chom.2018.05.012'],
    ['发酵食品共识','https://doi.org/10.1038/s41575-020-00390-5'],
    ['益生元共识','https://doi.org/10.1038/nrgastro.2017.75'],
    ['抗生素暴露研究','https://doi.org/10.1038/s41564-018-0257-9'],
    ['微生物与生活方式背景研究','https://doi.org/10.1038/nature18966']
  ];
  const notes = {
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
    if (field.food) return (value === ecologyData.frequency[0] ? '这一类已记录为不摄入。' : '') +
      field.food.relation + '同类食物的成分不同，频率也不代表实际摄入量。';
    if (field.layout === 'stool') return 'Bristol ' + value[0] + ' 型为「' +
      ecologyData.stoolDetails[Number(value[0])-1] + '」。形态仅是观察转运情况的参考。';
    if (field.key === 'antibiotic' && value === '没有') return '本次记录为过去 90 天未使用抗生素。这只说明该时间窗口的用药背景，无法判断菌群状态。';
    if (field.key === 'symptomDays' && Number(value) === 0) return '你记录了这项感受在过去 7 天未出现。零天是明确回答，与尚未记录或不确定不同。';
    if (value === '不确定' || value === '不愿透露') return '已记录你的选择。组合观察会跳过无法确认的值，不会把它当作没有相关行为。';
    return notes[field.key] ?? '';
  }
  return { sources, evidence, feedback };
})();
