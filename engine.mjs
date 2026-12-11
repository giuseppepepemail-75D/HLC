export const STATUS = ['recommended', 'usable', 'not_recommended', 'combination', 'second_line'];
export const COLORS = {recommended:'green', usable:'amber', not_recommended:'red', combination:'amber', second_line:'amber'};

export function evaluateProduct(config, product, answers) {
  const details = config.criteria.map(c => {
    const option = c.options.find(o => o.id === answers[c.id]);
    const status = option ? product.rules?.[c.id]?.[option.id] : null;
    return {criterionId:c.id, criterion:c.label, option:option?.label ?? '', status};
  });
  if (details.some(d => !STATUS.includes(d.status))) return {status:null, reasons:['Completa tutti i criteri e le configurazioni.'], details, association:false, secondLine:false};
  const district = details.find(d => d.criterionId === 'district');
  if (!district || ['combination','second_line'].includes(district.status)) return {status:null,reasons:['Configurazione del distretto non valida.'],details,association:false,secondLine:false};
  const others = details.filter(d => d !== district);
  const association = others.some(d => d.status === 'combination');
  const secondLine = others.some(d => d.status === 'second_line');
  let status;
  if (district.status === 'not_recommended') status = 'not_recommended';
  else if (association || secondLine) status = 'usable';
  else if (others.some(d => d.status === 'not_recommended')) status = 'not_recommended';
  else if (details.some(d => d.status === 'usable')) status = 'usable';
  else status = 'recommended';
  let reasons;
  if (district.status === 'not_recommended') reasons = [district.criterion + ': ' + config.statusLabels.not_recommended.toLowerCase()];
  else if (status === 'recommended') reasons = ['Tutti i criteri sono raccomandati.'];
  else if (association || secondLine) reasons = others.filter(d => ['combination','second_line'].includes(d.status)).map(d => d.criterion + ': ' + config.statusLabels[d.status]);
  else reasons = details.filter(d => d.status === status).map(d => d.criterion);
  return {status,reasons,details,association,secondLine};
}

export function evaluateAll(config, answers) {
  return config.products.filter(p => p.active).map(product => ({product,...evaluateProduct(config,product,answers)}));
}

export function emptyRules(config) {
  return Object.fromEntries(config.criteria.map(c => [c.id,Object.fromEntries(c.options.map(o => [o.id,null]))]));
}
