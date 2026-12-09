'use strict';
const $ = id => document.getElementById(id);
const records = JSON.parse($('records').textContent);
const names = {trends:'Population trends',outcomes:'Long-term outcomes','treatment-coverage':'Treatment coverage'};
const articles = [...document.querySelectorAll('.paper')];
const titles = ['Executive report','Population trends','Depression across the life course','Prevention and treatment','Funding and delivery','What the research missed','Research log'];
const summary = ['The findings, implications and scenarios in one place.','Surveys, diagnoses and the US survey redesign.','Recovery, recurrence, menopause and later diagnoses.','From collaborative care to precision medicine and brain stimulation.','Public programmes, foundations, companies and access to treatment.','Historical coverage, selective reporting and new national surveys.','Search decisions, calculations and figure provenance.'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const human = s => s.replaceAll('_',' ');
function option(el, value, label){el.add(new Option(label,value));}
function trendLabel(r,rows){return [r.country,r.survey,r.age_group,r.population==='All'?'':r.population,r.outcome,rows[0].wave+(rows.length>1?'–'+rows.at(-1).wave:'')].filter(Boolean).join(' · ');}
function plot(rows){
  const w=500,h=185,left=40,right=448,top=30,bottom=143;
  const values=rows.map(r=>+r.estimate_pct);
  const max=Math.max(5,Math.ceil(Math.max(...values)/5)*5);
  const start=+rows[0].year_end,end=+rows.at(-1).year_end;
  const x=r=>left+(end === start ? 0.5 : (r.year_end-start)/(end-start))*(right-left);
  const y=v=>bottom-v/max*(bottom-top);
  const ticks=[0,max/2,max].map(v=>'<line x1="'+left+'" x2="'+right+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="0" y="'+(y(v)+4)+'">'+v+'%</text>').join('');
  const points=rows.map(r=>x(r)+','+y(+r.estimate_pct)).join(' ');
  const labels=rows.map((r,i)=>'<circle cx="'+x(r)+'" cy="'+y(+r.estimate_pct)+'" r="4"><title>'+esc(r.wave+' · '+r.estimate_pct+'%')+'</title></circle>'+((rows.length<=6||i===0||i===rows.length-1)?'<text text-anchor="middle" x="'+x(r)+'" y="170">'+esc(r.year_end)+'</text>':'')).join('');
  const last=rows.at(-1);
  return '<svg class="plot" role="img" viewBox="0 0 '+w+' '+h+'" aria-label="'+esc(trendLabel(last,rows)+'. '+rows.map(r=>r.wave+' '+r.estimate_pct+' percent').join(', '))+'">'+ticks+'<polyline points="'+points+'"/>'+labels+'<text class="end" x="'+(x(last)+8)+'" y="'+(y(+last.estimate_pct)-9)+'">'+esc(last.estimate_pct)+'%</text></svg>';
}
const ages=['12-17','18-25','26-49','50plus'];
ages.forEach(a=>option($('hero-age'),a,'Ages '+a.replace('-', '–').replace('plus','+')));
$('hero-age').value='18-25';
function drawHero(){const rows=records.trends.filter(r=>r.series_id==='nsduh_2021on_mde_'+$('hero-age').value);$('hero-chart').innerHTML=plot(rows);$('hero-source').href=rows[0].source_url;}
$('hero-age').onchange=drawHero;drawHero();
const columns={
  trends:[['country','Country'],['survey','Survey'],['age_group','Age'],['outcome','Measure'],['wave','Wave'],['estimate_pct','Estimate (%)']],
  outcomes:[['study','Study'],['setting','Setting'],['group_or_comparison','Group or comparison'],['outcome','Outcome'],['estimate','Estimate'],['measure','Unit']],
  'treatment-coverage':[['region','Region'],['study_year','Year'],['estimate_pct','Coverage (%)'],['low95_ui_pct','Lower 95% UI'],['high95_ui_pct','Upper 95% UI']]
};
let filtered=[];
function groupKey(k,r){return k==='trends'?r.series_id:k==='outcomes'?r.study:r.region;}
function resetSeries(){
  const k=$('dataset').value, rows=records[k]; $('series').replaceChildren();option($('series'),'','All series / studies');
  for(const v of new Set(rows.map(r=>groupKey(k,r)))){const group=rows.filter(r=>groupKey(k,r)===v);option($('series'),v,k==='trends'?trendLabel(group[0],group):v);}
}
function renderTable(){
  const k=$('dataset').value, v=$('series').value, q=$('query').value.trim().toLowerCase();
  const rows=records[k].filter(r=>!v||groupKey(k,r)===v);
  filtered=rows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(q));
  $('count').textContent=filtered.length+' of '+records[k].length+' observations';
  $('download').disabled=!filtered.length;
  const chart=$('series-chart');chart.hidden=!(k==='trends'&&v&&rows.length);
  if(!chart.hidden)chart.innerHTML='<h3>'+esc(rows[0].outcome)+'</h3><p>'+esc(trendLabel(rows[0],rows))+'</p>'+plot(rows)+'<small>Full selected series. Search filters the table below.</small>';
  const cols=columns[k];
  const html=filtered.map((r,i)=>'<tr>'+cols.map(([key])=>'<td>'+esc(r[key])+'</td>').join('')+'<td><button class="detail" aria-expanded="false" aria-controls="row-'+i+'">Details</button></td></tr><tr id="row-'+i+'" hidden><td colspan="'+(cols.length+1)+'"><dl>'+Object.entries(r).filter(([,v])=>v).map(([key,val])=>'<div><dt>'+esc(human(key))+'</dt><dd>'+(key.endsWith('url')?'<a href="'+esc(val)+'">Open source ↗</a>':esc(val))+'</dd></div>').join('')+'</dl></td></tr>').join('');
  $('table').innerHTML=html?'<div class="scroll" tabindex="0" role="region" aria-label="Observations"><table><thead><tr>'+cols.map(([,label])=>'<th scope="col">'+label+'</th>').join('')+'<th>Record</th></tr></thead><tbody>'+html+'</tbody></table></div>':'<p class="empty">No observations match. Try a different term or select all series.</p>';
}
$('table').onclick=e=>{const b=e.target.closest('.detail');if(!b)return;const row=$(b.getAttribute('aria-controls'));row.hidden=!row.hidden;b.setAttribute('aria-expanded',String(!row.hidden));b.textContent=row.hidden?'Details':'Close';};
$('dataset').onchange=()=>{location.hash='data/'+$('dataset').value;};
$('series').onchange=renderTable;$('query').oninput=renderTable;
$('download').onclick=()=>{
  if(!filtered.length)return;
  const keys=Object.keys(filtered[0]), quote=v=>'"'+String(v).replaceAll('"','""')+'"';
  const csv=[keys,...filtered.map(r=>keys.map(k=>r[k]))].map(row=>row.map(quote).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=$('dataset').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('library-list').innerHTML=articles.map((a,i)=>'<a href="#'+a.id.slice(4)+'"><div><h2>'+titles[i]+'</h2><p>'+summary[i]+'</p></div><span>↗</span></a>').join('');
function route(){
  const [key,subset]=location.hash.slice(1).split('/');
  if(key==='maincontent')return;
  const anchor = key && $(key);
  const doc=articles.find(a=>a.id==='doc-'+key) || (anchor && anchor.closest('.paper'));
  const page=doc?'reader':['data','library'].includes(key)?key:'overview';
  for(const id of ['overview','data','library','reader'])$(id).hidden=id!==page;
  document.querySelectorAll('header nav a').forEach(a=>{if(a.hash==='#'+(doc?'library':page))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  articles.forEach(a=>a.hidden=a!==doc);
  if(page==='data'){$('dataset').value=Object.hasOwn(records,subset)?subset:'trends';$('query').value='';resetSeries();renderTable();}
  if(doc){const headings=[...doc.querySelectorAll('h2,h3')];$('jump').replaceChildren();option($('jump'),'','Jump to a section…');headings.forEach(h=>option($('jump'),h.id,h.textContent));}
  document.title=(doc?titles[articles.indexOf(doc)]:page==='data'?'Data explorer':page==='library'?'Evidence library':'Youth depression in focus')+' · Anna Research';
  if (doc && anchor) anchor.scrollIntoView();
  else window.scrollTo(0,0);
}
$('jump').onchange=e=>$(e.target.value)?.scrollIntoView();
document.querySelector('.skip').onclick = event => {event.preventDefault(); $('maincontent').focus();};
window.addEventListener('hashchange',()=>{route();$('maincontent').focus({preventScroll:true});});route();
