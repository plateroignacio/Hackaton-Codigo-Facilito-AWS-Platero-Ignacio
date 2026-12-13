const state=new URLSearchParams(location.search).get('state')||'0'
const get=id=>document.getElementById(id)
const panel=document.querySelector('dialog')
document.querySelector('.close').onclick=()=>panel.close()
document.querySelector('.item').onclick=()=>panel.showModal()
if(state!=='0')get('badge').textContent='Private audit · Preview'
get('origin').textContent=['Source: LOCAL · Simulated','Source: LOCAL','Preparing explanation…','Source: BEDROCK · Preview','Source: LOCAL · Fallback','Explanation unavailable. Local guidance retained.'][state]
get('ask').hidden=state==='0'
get('ask').disabled=state==='2'
get('ask').onclick=()=>{location.search='?state=3'}
panel.showModal()
if(state==='1'){
 document.querySelectorAll('details').forEach(d=>d.open=true)
 panel.scrollTop=panel.scrollHeight
}
