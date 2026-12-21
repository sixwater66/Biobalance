const questionnaireRules = (() => {
  const { foods, frequency, frequencyLabels, symptoms, stages } = ecologyData;
  const fields = stages.flatMap(stage=>stage.fields);
  const dietCount = (answers,id) => frequency.indexOf(answers['diet-'+id]);
  function labelValue(key,value,answers) {
    const field=fields.find(item=>item.key===key);
    if (key==='bristol' && typeof value==='string') return value[0]+' 型 · '+(ecologyData.stoolDetails[Number(value[0])-1] ?? value);
    if (field?.food) {
      const week=answers?.dietWeek?.[field.food.id];
      const days=Array.isArray(week)?week.length:answers?.dietDays?.[field.food.id];
      return days!=null ? '上周 '+days+' 天' : frequencyLabels[frequency.indexOf(value)] ?? value;
    }
    return field?.labels?.[field.options.indexOf(value)] ?? value;
  }
  const alcoholKey = answers => dietCount(answers,'beer')>=0 ? 'diet-beer' : 'drinking';
  function privateRows(a) {
    const hidden = new Set(fields.flatMap(field=>field.follow?.filter(child=>{
      if(child.when && !child.when(a[field.key]??'')) return true;
      return field.showFollow ? !field.showFollow(a[field.key],a) : field.food && dietCount(a,field.food.id)<=0;
    }).map(child=>child.key)??[]));
    const result=fields.filter(field=>field.layout!=='body' && !field.food && !hidden.has(field.key) && a[field.key] != null).map(field=>{
      const value=labelValue(field.key,a[field.key]);
      return [field.label,Array.isArray(value)?value.join('、'):value];
    });
    if(alcoholKey(a)==='drinking' && a.drinking!=null) {
      result.push(['饮酒（旧记录 · 过去 28 天）',a.drinkingDays==null ? a.drinking : a.drinkingDays+' 天']);
    }
    if(a.smokingDays!=null && !a.smokingWeek && typeof a.smoking==='string' && a.smoking.startsWith('过去 30 天吸烟')) {
      result.push(['吸烟天数（旧记录 · 过去 30 天）',a.smokingDays+' 天']);
    }
    if (a.bowel && !a.bowel7) result.push(['排便频率（旧记录）',a.bowel]);
    for(const {key,label} of symptoms) {
      if(a.symptomDays?.[key] != null) result.push([label,a.symptomDays[key]+' 天'+(a.symptomRegions?.[key]?' · '+a.symptomRegions[key]:'')]);
      else if(a[key]) result.push([label+'（旧记录）',a[key]]);
    }
    return result;
  }
  return { dietCount, labelValue, alcoholKey, privateRows };
})();
