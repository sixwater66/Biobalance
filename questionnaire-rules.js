const questionnaireRules = (() => {
  const { foods, frequency, frequencyLabels, symptoms, stages } = ecologyData;
  const fields = stages.flatMap(stage=>stage.fields);
  const dietCount = (answers,id) => frequency.indexOf(answers['diet-'+id]);
  function labelValue(key,value) {
    const field=fields.find(item=>item.key===key);
    if (key==='bristol' && typeof value==='string') return value[0]+' 型 · '+(ecologyData.stoolDetails[Number(value[0])-1] ?? value);
    if (field?.food) return frequencyLabels[frequency.indexOf(value)] ?? value;
    return field?.labels?.[field.options.indexOf(value)] ?? value;
  }
  function answered(answers,key) {
    const value=answers[key];
    return value != null && value !== '' && value !== '不确定' && value !== '不愿透露';
  }
  const supplementKnown = (answers,key) => answered(answers,key) && !['偶尔','经常'].includes(answers[key]);
  function observations(a) {
    const fiber=['greens','lemon','oats','soy'].filter(id=>dietCount(a,id)>0);
    const foodBasis = ids=>ids.map(id=>foods.find(food=>food.id===id).category+'：'+frequencyLabels[dietCount(a,id)]);
    const basis = keys=>keys.map(key=>fields.find(field=>field.key===key).label+'：'+labelValue(key,a[key]));
    const results=[];
    const add=(title,answers,explanation,caveat,refs)=>results.push({title,answers,explanation,caveat,refs});
    if(fiber.length>=2) add('膳食纤维资源组合',foodBasis(fiber),
      '蔬果、全谷物和豆类可能提供结构不同的纤维或抗性淀粉，构成不同的潜在发酵底物。',
      '摄入频率无法换算为纤维克数，也不能预测个人菌群的发酵产物。',[questionnaireKnowledge.evidence[0]]);
    const fermented=['yogurt','kimchi'].filter(id=>dietCount(a,id)>0);
    const supplements=['probiotic','prebiotic'].filter(key=>supplementKnown(a,key));
    if(fermented.length && supplements.length) add('发酵食品与补充剂',[...foodBasis(fermented),...basis(supplements)],
      '发酵食品可能带来代谢产物或活微生物；益生菌和益生元补充剂分别记录微生物与可利用底物。',
      '产品工艺、菌株和剂量未知，食用发酵食品不等同于服用益生菌。',questionnaireKnowledge.evidence.slice(1,3));
    if(fiber.length && answered(a,'bristol') && answered(a,'bowel7')) add('排便线索与饮食资源',[...basis(['bowel7','bristol']),...foodBasis(fiber)],
      '次数、形态与饮食一起描述肠道环境。形态可作转运线索，膳食纤维可提供部分发酵底物。',
      '这组自述不测量转运速度，无法分辨各因素的影响方向。',[questionnaireKnowledge.sources[0],questionnaireKnowledge.evidence[0]]);
    const exposures=['antibiotic','otherDrug','probiotic'].filter(key=>key==='probiotic'?supplementKnown(a,key):answered(a,key));
    if(exposures.length>=2 && (ecologyData.antibioticUsed(a.antibiotic) || ecologyData.otherDrugUsed(a.otherDrug))) add('外部干预与生态背景',basis(exposures),
      '用药与补充剂记录描述了不同的暴露。研究观察到某些抗生素与菌群组成变化存在关联。',
      '个体差异、药物类别和用药原因均可能影响观察，不能据此推断变化或给出用药建议。',[questionnaireKnowledge.evidence[3]]);
    const habits=['sleep','exercise','smoking','drinking'].filter(key=>answered(a,key));
    if(habits.length>=3) add('生活方式与肠道环境',basis(habits),
      '睡眠、活动及烟酒暴露可以共同描述生活背景。研究分析肠道微生态差异时，会同时考虑多种环境因素。',
      '自述生活方式无法判断哪个因素造成变化，也不能换算成健康评分。',[questionnaireKnowledge.evidence[4]]);
    return results.slice(0,4);
  }
  function privateRows(a) {
    const hidden = new Set(fields.flatMap(field=>field.follow?.filter(()=>{
      return field.showFollow ? !field.showFollow(a[field.key]) : field.food && dietCount(a,field.food.id)<=0;
    }).map(child=>child.key)??[]));
    const result=fields.filter(field=>field.layout!=='body' && !field.food && !hidden.has(field.key) && a[field.key] != null).map(field=>{
      const value=labelValue(field.key,a[field.key]);
      return [field.label,Array.isArray(value)?value.join('、'):value];
    });
    if (a.bowel && !a.bowel7) result.push(['排便频率（旧记录）',a.bowel]);
    for(const {key,label} of symptoms) {
      if(a.symptomDays?.[key] != null) result.push([label,a.symptomDays[key]+' 天'+(a.symptomRegions?.[key]?' · '+a.symptomRegions[key]:'')]);
      else if(a[key]) result.push([label+'（旧记录）',a[key]]);
    }
    return result;
  }
  return { dietCount, labelValue, observations, privateRows };
})();
