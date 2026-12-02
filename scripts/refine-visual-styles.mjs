import fs from 'node:fs';
import postcss from 'postcss';
const file='src/site.css',root=postcss.parse(fs.readFileSync(file,'utf8'));
root.walkRules(rule=>{
 if(rule.selector.includes('.pe')){rule.remove();return;}
 if(/\bimg\b/.test(rule.selector)){
  rule.selector=rule.selector.replace(/\bimg\b/g,':is(img,.site-photo)');
  rule.walkDecls('object-fit',d=>rule.append({prop:'background-size',value:d.value}));
 }
});
root.walkAtRules('keyframes',rule=>{if(rule.params.startsWith('pe-'))rule.remove();});
fs.writeFileSync(file,root.toString());
