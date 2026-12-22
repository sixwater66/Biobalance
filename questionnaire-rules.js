const questionnaireRules = (() => {
  const { frequency, frequencyLabels, stages } = ecologyData;
  const fields = stages.flatMap(stage=>stage.fields);
  const toyDietLabels = ['没有吃', '少吃', '频繁吃'];
  const dietCount = (answers,id) => frequency.indexOf(answers['diet-'+id]);
  function labelValue(key,value,answers) {
    const field=fields.find(item=>item.key===key);
    if (key==='bristol' && typeof value==='string') return value[0]+' 型 · '+(ecologyData.stoolDetails[Number(value[0])-1] ?? value);
    if (field?.food) {
      const toyLevel = answers?.dietToys?.[field.food.id];
      if (toyLevel != null) return toyDietLabels[toyLevel];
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
    const result=fields.filter(field=>!field.food && !hidden.has(field.key) && a[field.key] != null).map(field=>{
      const value=labelValue(field.key,a[field.key]);
      return [field.label,Array.isArray(value)?value.join('、'):value];
    });
    if(alcoholKey(a)==='drinking' && a.drinking!=null) {
      result.push(['饮酒（旧记录 · 过去 28 天）',a.drinkingDays==null ? a.drinking : a.drinkingDays+' 天']);
    }
    return result;
  }
  return { toyDietLabels, dietCount, labelValue, alcoholKey, privateRows };
})();
