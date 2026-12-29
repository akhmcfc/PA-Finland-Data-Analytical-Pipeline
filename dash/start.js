let TAB=+(location.hash.match(/^#survey-([123])$/)||[])[1]||1;
function show(i,user){
  TAB=i;[1,2,3].forEach(k=>{$('p'+k).hidden=k!==i;const t=$('t'+k);t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});
  const bar=document.querySelector('.tabbar').offsetHeight,deep=user&&$('main').getBoundingClientRect().top<innerHeight*.5;
  STAGE.build(i,picked());
  if(user){history.replaceState(null,'','#survey-'+i);const y=$(deep?'main':'story').getBoundingClientRect().top+scrollY-bar;if(deep||scrollY>y)scrollTo({top:y,behavior:'instant'})}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-skip]')){e.preventDefault();$('main').scrollIntoView();}});
document.addEventListener('click',e=>{const t=e.target.closest('[role=tab]');if(t)show(+t.id[1],true)});
document.addEventListener('keydown',e=>{const t=e.target.closest('[role=tab]');if(!t)return;const n={ArrowRight:TAB%3+1,ArrowLeft:(TAB+1)%3+1,Home:1,End:3}[e.key];if(n){e.preventDefault();show(n,true);$('t'+n).focus()}});
/* year dropdowns: single year, range, or everything before LIVE */
function sync(){
  const m=$('mode').value;$('gYear').hidden=m!=='single';$('gFrom').hidden=$('gTo').hidden=m!=='range';
  SEL=m==='hist'?[FIRST,LIVE-1]:m==='single'?[+$('year').value,+$('year').value]:[+$('from').value,+$('to').value];
  $('reset').disabled=m==='single'&&+$('year').value===LAST;
}
const update=()=>{sync();render();scrollTo({top:0,behavior:'instant'});$('say').textContent='Showing '+span(...SEL)};
document.addEventListener('click',e=>{
  const m=e.target.closest('.more');if(!m)return;
  const open=m.getAttribute('aria-expanded')!=='true',li=m.previousElementSibling.querySelectorAll('li');
  li.forEach((l,i)=>l.hidden=!open&&i>=+m.dataset.show);m.setAttribute('aria-expanded',open);m.textContent=open?'Show fewer':'Show all '+li.length;
});
document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-at]'),k=t&&t.dataset.at;document.querySelectorAll('[data-at]').forEach(x=>x.classList.toggle('hot',x.dataset.at===k))});
$('mode').innerHTML=`<option value="single">Single year</option><option value="range">Year range</option><option value="hist">Historical (${FIRST}-${LIVE-1})</option>`;
['year','from','to'].forEach(i=>$(i).innerHTML=YEARS.map(y=>`<option>${y}</option>`).join(''));
const reset=()=>{$('mode').value='single';$('year').value=LAST;$('from').value=FIRST;$('to').value=LAST};
reset();
const q=location.search.match(/(\d{4})-(\d{4})/);
if(q&&PA.ranges[q[1]+'-'+q[2]]){if(q[1]===q[2])$('year').value=q[1];else{$('mode').value=+q[1]===FIRST&&+q[2]===LIVE-1?'hist':'range';$('from').value=q[1];$('to').value=q[2]}}
$('mode').onchange=$('year').onchange=update;
$('from').onchange=()=>{if(+$('from').value>+$('to').value)$('to').value=$('from').value;update()};
$('to').onchange=()=>{if(+$('to').value<+$('from').value)$('from').value=$('to').value;update()};
$('reset').onclick=()=>{reset();update()};
$('foot').textContent=(PA.updated?'Published '+PA.updated+'. ':'Live from the local database. ')+'Group totals only, never individual answers. Map outline: Natural Earth.';
sync();render();
