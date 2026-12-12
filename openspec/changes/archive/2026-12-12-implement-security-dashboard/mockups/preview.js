// Interactive, local-only review of the approved visual system.
const $ = s => document.querySelector(s)
const paths = {
  Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Findings:'M12 3 1.5 21h21L12 3Zm0 6v5m0 3h.01',
  Controls:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  demo:'M8 3h8M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 15h10',
  arrow:'M4 12h16m-6-6 6 6-6 6', next:'m9 5 7 7-7 7', down:'m5 9 7 7 7-7',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  region:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  PASS:'m7 12 3 3 7-7', FAIL:'m8 8 8 8m0-8-8 8', ERROR:'M12 7v6m0 4h.01',
  UNKNOWN:'M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01', NOT_APPLICABLE:'M7 12h10',
  close:'m5 5 14 14M19 5 5 19', search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
  IAM:'M14 14a6 6 0 1 0-4-4L2 18v4h5v-3h3v-2zM17 7h.01',
  EC2:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  EBS:'M3 6a9 4 0 0 0 18 0 9 4 0 0 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
  S3:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0l3 13q6 4 12 0l3-13',
  CloudTrail:'M5 2h10l5 5v15H5zM15 2v6h5M9 12h7m-7 4h5',
  info:'M12 11v6m0-10h.01'
}
const icon = (name,circle=false) => '<svg aria-hidden="true" viewBox="0 0 24 24">'+(circle?'<circle cx="12" cy="12" r="10"/>':'')+'<path d="'+paths[name]+'"/></svg>'
const levels=['CRITICAL','HIGH','MEDIUM','LOW']
const caption = s => s[0]+s.slice(1).toLowerCase().replace('_',' ')
const tone = s => 'style="--tone:var(--'+(s==='NOT_APPLICABLE'?'na':s.toLowerCase())+')"'
const tag = s => '<span class="tag" '+tone(s)+'>'+icon(s,true)+caption(s)+'</span>'
const severity = s => '<span class="severity" '+tone(s)+'><svg aria-hidden="true" viewBox="0 0 20 20">'+[0,1,2,3].map(i=>'<path d="M'+(3+5*i)+' 17V'+(14-i*4)+'" opacity="'+(i<4-levels.indexOf(s)?1:.22)+'"/>').join('')+'</svg>'+caption(s)+'</span>'
const badge = '<span class="demo">'+icon('demo')+'<b>DEMO</b> · Synthetic data</span>'
const main=$('main'), dialog=$('dialog'), page=Number(document.body.dataset.page)
const params = new URLSearchParams(location.search)
const scenario = Object.hasOwn(examples,params.get('sample')) ? params.get('sample') : 'sample'
const scan=examples[scenario], rows=scan.controls.flatMap(c=>c.findings).sort((a,b)=>levels.indexOf(a.severity)-levels.indexOf(b.severity))
const number = id => Number(id.slice(-1))-1
const views=['Overview','Findings','Controls'], current=page===0?0:page===3?2:1
const href = (i,extra='')=>'security-'+views[i].toLowerCase()+'.html?sample='+scenario+extra
const previewStates={sample:'Sample audit',partial:'Partial audit',clean:'No findings',failed:'Failed audit',loading:'Loading',empty:'No audits',error:'Request error'}
const mode=Object.hasOwn(previewStates,params.get('sample'))?params.get('sample'):'sample'
const scenarios = '<label class="choose">'+icon('layers')+'<select aria-label="Synthetic scenario" id="sample">'+Object.entries(previewStates).map(([k,v])=>'<option value="'+k+'" '+(mode===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+icon('down')+'</label>'
$('#top').innerHTML='<div class="bar"><a class="logo" href="'+href(0)+'"><img src="../../../../../design-system/assets/logo.svg" alt="Provisional logo"><span><b data-brand-name></b><small>Provisional logo</small></span></a><nav aria-label="Primary">'+views.map((v,i)=>'<a href="'+href(i)+'" '+(current===i?'aria-current="page"':'')+'>'+icon(v)+v+'</a>').join('')+'</nav>'+badge+'</div>'
const meta='<div class="meta"><span>'+icon('region')+scan.scope.region+'</span><span>'+icon('time')+'Dec 12, 2026 · 14:32 UTC</span></div>'
const title = '<div class="head"><div><h1>Security '+views[current]+'</h1>'+(examples[mode]?meta:'')+'</div>'+scenarios+'</div>'
const note = scan.provisional?'<p class="notice" role="status">'+icon('info',true)+(scan.status==='FAILED'?'Audit failed. No controls could be evaluated.':'Provisional score. Coverage is incomplete. Check controls marked Unknown or Error.')+'</p>':''
const facts=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>'
const link=(i,text)=>'<a class="more" href="'+href(i)+'">'+text+icon('arrow')+'</a>'
function summary(){
  const ticks=Array.from({length:51},(_,i)=>'<path d="M110 10v'+(i%5?14:21)+'" transform="rotate('+(i*4.8-120)+' 110 110)" stroke="var(--'+(scan.score!=null&&i*2<scan.score?'electric':'border')+')"/>').join('')
  const value=scan.score===null?'No score':scan.score
  const gauge='<div class="gauge"><svg viewBox="0 0 220 164" aria-hidden="true">'+ticks+'</svg><div class="value '+(String(value).length>3?'small':'')+'"><strong>'+value+'</strong>'+(scan.score===null?'':'<span>/ 100</span>')+'</div></div>'
  const assessed=scan.controls.filter(c=>['PASS','FAIL'].includes(c.status)).length
  const coverage=scan.coverage===null?'Not available':scan.coverage+'%'
  const counts=levels.map(s=>rows.filter(f=>f.severity===s).length)
  return '<div class="summary"><section class="score"><h2>Security score</h2><div class="scorebody">'+gauge+'<dl>'+facts('Coverage',coverage)+facts('Controls evaluated',assessed+' / 6')+facts('Affected references',new Set(rows.map(r=>r.resourceRef)).size)+'</dl></div></section>'+
  '<section class="dist"><h2>Finding severity</h2><div class="total"><strong>'+rows.length+'</strong> confirmed findings</div><div class="stack" aria-hidden="true">'+counts.map((n,i)=>n?'<i style="flex:'+n+';background:var(--'+levels[i].toLowerCase()+')"></i>':'').join('')+'</div><div class="legend">'+levels.map((s,i)=>'<a href="'+href(1,'&severity='+s)+'">'+severity(s)+'<b>'+counts[i]+'</b></a>').join('')+'</div></section></div>'
}
const service = i=>'<span class="service">'+icon(services[i])+'</span>'
const empty=()=>'<p class="empty">'+(scan.provisional?'No confirmed findings. Coverage is incomplete.':'No findings in this audit.')+'</p>'
function item(f){
  const i=number(f.remediationId)
  return '<button class="item" data-detail="'+f.findingId+'">'+service(i)+'<span class="label"><b>'+f.summary+'</b><small>'+f.remediationId+' · '+services[i]+'</small></span>'+severity(f.severity)+icon('next')+'</button>'
}
function overview(){
 return summary()+'<div class="pair"><section><div class="heading"><h2>Priority findings</h2>'+link(1,'All findings')+'</div>'+(rows.map(item).join('')||empty())+'</section><section><div class="heading"><h2>Control results</h2>'+link(2,'All controls')+'</div>'+scan.controls.map((c,i)=>'<a class="quick" href="'+href(2,'&rule='+c.ruleId)+'"><code>'+c.ruleId+'</code><b>'+labels[i]+'</b>'+tag(c.status)+'</a>').join('')+'</section></div>'
}
function controls(){
 return '<section class="list"><div class="heading"><h2>Audit controls <span class="num">6</span></h2><span class="quiet">Total resources evaluated: unavailable</span></div>'+scan.controls.map((c,i)=>'<details '+((params.get('rule')||'NUV-004')===c.ruleId?'open':'')+'><summary>'+service(i)+'<code>'+c.ruleId+'</code><b>'+labels[i]+'</b>'+tag(c.status)+icon('down')+'</summary><div class="evidence"><div><strong>Control evidence</strong><p>'+c.evidenceSummary+'</p><code>'+c.reasonCode+'</code></div>'+(c.findings.length?'<a class="more" href="'+href(1,'&rule='+c.ruleId)+'">View findings ('+c.findings.length+')'+icon('arrow')+'</a>':'')+'</div></details>').join('')+'</section>'
}
function show(f,trigger){
 const i=number(f.remediationId), d=descriptions[f.findingId]
 if(!d)return
 dialog.innerHTML='<div class="dialogbar">'+badge+'<button class="close" aria-label="Close finding" autofocus>'+icon('close')+'</button></div><div class="inside"><div class="kicker">Finding details</div><h2 id="detailTitle">'+f.summary+'</h2><div class="tags">'+severity(f.severity)+tag('FAIL')+'</div><dl>'+facts('Control','<code>'+f.remediationId+'</code>')+facts('Service',services[i])+facts('Resource',d.kind+' · <code>'+f.resourceRef+'</code>')+'</dl><h3>'+icon('search')+'Technical evidence</h3><p>'+d.evidence+'</p><h3>'+icon('Controls')+'Recommendation</h3><p>'+d.action+'</p><div class="verify"><b>Verify manually</b><p>'+d.verify+'</p></div><small>Source: Local · Synthetic example</small></div>'
 dialog.showModal()
 $('.close').onclick=()=>dialog.close()
 dialog.onclose=()=>{if(trigger)trigger.focus();else location.replace(href(1))}
}

function findings(){
 return '<section class="list"><div class="tools"><label>'+icon('search')+'<input type="search" aria-label="Search findings" placeholder="Search findings, controls or resources"></label><select id="severity" aria-label="Filter by severity"><option value="">All severities</option>'+levels.map(s=>'<option value="'+s+'">'+caption(s)+'</option>').join('')+'</select><select id="rule" aria-label="Filter by control"><option value="">All controls</option>'+scan.controls.map(c=>'<option>'+c.ruleId+'</option>').join('')+'</select><button class="more" id="clear">Reset filters</button></div><div class="result" role="status"></div><table aria-label="Audit findings"><thead><tr><th>Finding</th><th>Severity</th><th>Control</th><th>Resource ref.</th><th aria-label="Details"></th></tr></thead><tbody></tbody></table><div class="blank"></div></section>'
}
const states={empty:'No audits available.',loading:'Loading audit results…',error:'Unable to load this audit. Try another sample.'}
main.innerHTML=title+(states[mode]?'<section class="empty" role="status">'+states[mode]+'<br>'+link(current,'Open sample audit')+'</section>':note+[overview,findings,controls][current]())
$('#sample').onchange=e=>location.href=href(current).split('?')[0]+'?sample='+e.target.value
if(current===1&&examples[mode]){
 const q=$('input'), sev=$('#severity'),rule=$('#rule')
 for(const s of [sev,rule])s.value=params.get(s.id)||''
 function filter(){
  const shown=rows.filter(f=>(!sev.value||f.severity===sev.value)&&(!rule.value||f.remediationId===rule.value)&&[f.remediationId,f.summary,f.resourceRef,services[number(f.remediationId)]].join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))
  $('.result').textContent=shown.length+' of '+rows.length+' findings'
  $('tbody').innerHTML=shown.map(f=>{
    const i=number(f.remediationId)
    return '<tr><td><button class="cell" data-detail="'+f.findingId+'">'+service(i)+'<span class="label"><b>'+f.summary+'</b><small>'+services[i]+'</small></span></button></td><td>'+severity(f.severity)+'</td><td><code>'+f.remediationId+'</code></td><td><code>'+f.resourceRef+'</code></td><td>'+icon('next')+'</td></tr>'
  }).join('')
  $('.blank').innerHTML=shown.length?'':rows.length?'<p class="empty">No matches. Reset filters to show all findings.</p>':empty()
 }
 q.oninput=sev.onchange=rule.onchange=filter
 $('#clear').onclick=()=>{q.value=sev.value=rule.value='';filter();q.focus()}
 filter()
}
main.onclick=e=>{
 const t=e.target.closest('[data-detail]')||e.target.closest('tr')?.querySelector('[data-detail]')
 if(t)show(rows.find(f=>f.findingId===t.dataset.detail),t)
}
if(page===2&&rows.length&&examples[mode])show(rows[0])
