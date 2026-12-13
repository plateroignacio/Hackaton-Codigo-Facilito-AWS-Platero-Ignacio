// Fixed review states, without application logic or API access.
const $ = id => document.getElementById(id)
const records = [
 ['Dec 12 · 14:32','Complete','65','100%',0,3,0,0],
 ['Dec 9 · 14:32','Partial','38.89','61.11%',0,2,0,0],
 ['Dec 6 · 14:32','Complete','50','100%',1,2,1,0],
 ['Dec 3 · 14:32','Complete','35','100%',1,3,1,0]
]
const notes=['','Partial coverage on Dec 9. Missing findings are unverified.','Audit failed. No score or confirmed improvement.','The audit scopes differ. Choose another pair.','Reference continuity cannot be verified for these audits.','A second audit is needed to compare results.','No audits yet. Your first result will appear here.','Loading audit history…','History unavailable. Try loading the list again.']
function render(){
 const i=Number($('mode').value)
 $('state').textContent=notes[i]
 $('content').hidden=i>=6
 $('comparison').hidden=i!==0
 $('base').selectedIndex=i===1?1:0
 $('base').disabled=i===5
 $('current').disabled=i===5
 $('blocked').textContent=i===1?'2 persistent · 1 unverified. Score change unavailable.':i===2?'4 unverified. Check control evidence.':i?'Comparison unavailable.':''
 document.body.dataset.state=i
 const data=records.slice(0,i===5?1:4)
 if(i===2)data[0]=['Dec 12 · 14:32','Failed','No score','0%','—','—','—','—']
 $('rows').replaceChildren(...data.map(values=>{
 const row=document.createElement('tr')
 values.forEach((v,n)=>{
 const cell=row.insertCell()
 cell.dataset.label=document.querySelectorAll('th')[n].textContent
 cell.textContent=v
 })
 return row
 }))
}
$('mode').onchange=render
$('base').onchange=()=>{$('mode').value=$('base').selectedIndex;render()}
$('mode').value=new URLSearchParams(location.search).get('state')||'0'
render()
