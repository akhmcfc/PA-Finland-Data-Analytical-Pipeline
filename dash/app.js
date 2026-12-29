const $=id=>document.getElementById(id), LIVE=PA.live, YEARS=PA.years, FIRST=YEARS[0], LAST=YEARS[YEARS.length-1];
const span=(a,b)=>a==b?String(a):a+' to '+b;
let SEL=[LAST,LAST]; // the years on screen
/* Survey 2 and 3 answers belong to one cohort. Any other year gets an empty survey, never someone else's answers. */
const survey=(n,y)=>{const s=PA['survey'+n];return s&&(s.year||LIVE)===y?s:{responses_count:0,bootcampers_count:0,charts:[],window:null,missing:true}};
/* Before LIVE: offers from the chosen years are pooled. From LIVE on: only that year's own fresh answers. Mixed ranges show both, never added together. */
function picked(){
  const [a,b]=SEL,d=PA.ranges[a+'-'+b],past=a<LIVE&&d.historical_outcomes||null,rows=b>=LIVE?d.acceptance_by_year||[]:[],t=k=>rows.reduce((x,r)=>x+(r[k]||0),0);
  return{a,b,d,past,pastSpan:span(a,Math.min(b,LIVE-1)),fresh:b>=LIVE?{span:span(Math.max(a,LIVE),b),rows,bootcampers:t('bootcampers'),responses:t('responses'),with_offer:t('with_offer'),rate:d.acceptance_rate&&d.acceptance_rate!=='TBD'?d.acceptance_rate:null,note:d.acceptance_rate_note||'',done:rows.length>0&&rows.every(r=>r.status==='completed')}:null};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brk=s=>esc(s).replace(/\//g,'/<wbr>');
const pct=(a,b)=>{const p=100*a/b;return p>0&&p<1?'<1%':Math.round(p)+'%'};
const list=a=>new Intl.ListFormat('en-GB').format(a);
const sum=a=>a.reduce((x,r)=>x+r[1],0);
const grouped=l=>/^Other \(single/.test(l); // answers given by one person each, grouped when publishing
const pairs=(a,k)=>(a||[]).map(r=>[r[k],r.count]).sort((x,y)=>grouped(x[0])-grouped(y[0])||y[1]-x[1]);
const CAPITAL=['Helsinki','Espoo','Vantaa','Kauniainen'], HR='Helsinki region';
const JUNK=['joista olen kiinnostunut']; // sentence fragment recorded as a university
const UK=['Oxford','Cambridge','London School of Economics','Imperial College London',"King's College London",'University College London','Trinity College Dublin','Maynooth University','University of Manchester','University of Edinburgh','Durham University','University of Galway','University of St Andrews','University of Warwick'];
const EU=['Bocconi','Leiden University','University of Amsterdam','Maastricht University','Sciences Po','TU Delft','ETH Zürich','Erasmus University Rotterdam','Politecnico di Milano','University of St. Gallen'];
const US=['Harvard','Stanford','MIT','University of Pennsylvania','UC Berkeley','Columbia','Yale','New York University (NYU)','Princeton','Brown','McMaster University','Cornell','Dartmouth','Duke','Johns Hopkins','McGill','University of Toronto','University of Washington'];
const region=n=>UK.includes(n)||n==='UK & Ireland'?'--uk':US.includes(n)||n==='USA & Canada'?'--us':EU.includes(n)||n==='Mainland Europe'?'--eu':'--none';
const place=c=>CAPITAL.includes(c)?HR:c;

function bars(title,rows,base,o={}){
  const show=o.show||8,max=Math.max(1,...rows.map(r=>r[1]),o.rest||0);
  const li=(r,i,c='')=>`<li class="${c}"${i>=show?' hidden':''}${o.map&&MAP.at[place(r[0])]?` data-at="${esc(place(r[0]))}"`:''}${o.color?` style="--c:var(${o.color(r[0])})"`:''}><span class="t">${brk(r[0])}</span><i style="width:${100*r[1]/max}%"></i><b>${r[1]}</b><em>${pct(r[1],base)}</em></li>`;
  return `<div><h3>${esc(title)}</h3><ol class="rows">${rows.map((r,i)=>li(r,i)).join('')}${o.rest?li(['Other or not listed',o.rest],0,'rest'):''}</ol>`
    +(rows.length>show?`<button class="more" type="button" aria-expanded="false" data-show="${show}">Show all ${rows.length}</button>`:'')+(o.foot?`<p class="foot">${esc(o.foot)}</p>`:'')+'</div>';
}
function map(cities,A){
  const t={};cities.forEach(([c,n])=>{const p=place(c);if(MAP.at[p])t[p]=(t[p]||0)+n});
  const r=Object.entries(t).sort((x,y)=>y[1]-x[1]),k=r.length?40/Math.sqrt(r[0][1]):0,off=cities.length?A-sum(r):0;
  const lab=[];
  const g=r.map(([c,n])=>{const [x,y]=MAP.at[c],R=Math.max(4,k*Math.sqrt(n)),left=x>MAP.w*.72;
    const ly=c===HR?y+R+20:y+5,lx=c===HR?x:left?x-R-6:x+R+6;
    const w=(c.length+4)*8,bx=c===HR?x-w/2:left?lx-w:lx,box=[bx,ly-15,bx+w,ly+4];
    const hit=lab.some(q=>box[0]<q[2]&&box[2]>q[0]&&box[1]<q[3]&&box[3]>q[1])||r.some(([o,m])=>o!==c&&(()=>{const[a,b]=MAP.at[o],Q=k*Math.sqrt(m);return a+Q>box[0]&&a-Q<box[2]&&b+Q>box[1]&&b-Q<box[3]})());
    if(!hit)lab.push(box);
    return `<g data-at="${esc(c)}" class="${hit?'small':''}"><circle cx="${x}" cy="${y}" r="${R.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${c===HR?'middle':left?'end':'start'}">${esc(c)} ${n}</text><title>${esc(c)}: ${n} of ${A} applicants (${pct(n,A)})</title></g>`});
  return `<div class="map"><svg viewBox="0 -4 ${MAP.w} ${MAP.h+44}" role="img" aria-label="Map of Finland with a circle for each city, sized by applicants. ${esc(r.slice(0,4).map(x=>x[0]+' '+x[1]).join(', '))}."><path d="${MAP.d}"/>${g.join('')}</svg><p class="foot">Bigger circles mean more applicants. Helsinki region is Helsinki, Espoo, Vantaa and Kauniainen. The map leaves out ${off} applicants from abroad, smaller places or with no city listed.</p></div>`;
}
const dots=n=>`<span class="d" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
const TITLES={biggest_challenge:'Biggest challenge',changed_destination:'Changed destination',changed_universities:'Changed universities',changed_major:'Changed major',resources_used:'Resources used'};
const units=c=>!c.rows.length&&!c.o?'<p class="foot">No answers yet.</p>':`<ul class="units">${c.rows.map(r=>`<li><span>${brk(r[0])}</span>${dots(r[1])}<b>${r[1]}</b></li>`).join('')}</ul>${c.o?`<p class="foot">Plus ${c.o} answer${c.o>1?'s':''} given only once.</p>`:''}`;

function outcomes(H,head,extra){
  const c=(n,k)=>`<i class="pd ${k}"></i>`.repeat(n);
  return `<h2>${head}</h2><p class="note">${extra}Each dot is one bootcamper. Only people who replied can be counted, so the real number of offers could be higher.</p>
  <ul class="key"><li><i class="pd o"></i>Got an offer abroad</li><li><i class="pd"></i>Replied, no offer abroad reported</li><li><i class="pd x"></i>Didn't reply</li></ul>
  <ul class="coh">${H.years.map(y=>`<li><span class="y">${y.year}</span><span class="d" aria-hidden="true">${c(y.with_offer,'o')}${c(y.responses-y.with_offer,'')}${c(y.bootcampers-y.responses,'x')}</span><span class="s"><b>${y.with_offer} offer${y.with_offer===1?'':'s'}</b> from ${y.responses} replies, out of ${y.bootcampers} bootcampers. ${y.studying_abroad||'None'} studying abroad.</span></li>`).join('')}</ul>`;
}
function donut(title,parts,big,small,foot){
  const T=parts.reduce((x,p)=>x+p.n,0),R=80,C=2*Math.PI*R,live=parts.filter(p=>p.n),gap=live.length>1?3:0;let o=0;
  const arcs=live.map(p=>{const L=C*p.n/T,s=`<circle cx="105" cy="105" r="${R}" fill="none" stroke="${p.c}" stroke-width="32" stroke-dasharray="${Math.max(1,L-gap).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-o).toFixed(2)}" transform="rotate(-90 105 105)"><title>${esc(p.l)}: ${p.n} of ${T} (${pct(p.n,T)})</title></circle>`;o+=L;return s}).join('');
  return `<div><h3>${esc(title)}</h3><div class="donut"><svg viewBox="0 0 210 210" aria-hidden="true">${arcs}<text class="big" x="105" y="114">${big}</text><text class="sm" x="105" y="134">${esc(small)}</text></svg><ul>${parts.map(p=>`<li><i style="background:${p.c}"></i><span>${esc(p.l)}</span><b>${p.n}</b></li>`).join('')}</ul></div>${foot?`<p class="foot">${esc(foot)}</p>`:''}</div>`;
}
function vcols(title,rows,o={}){
  const m=Math.max(1,...rows.map(x=>x.n)),H=o.h||190;
  const alt=o.base?`<div class="narrow">${bars(title,rows.map(x=>[x.l,x.n]),o.base,{show:20,foot:o.foot,color:o.color})}</div>`:'';
  return `${alt}<div${alt?' class="broad"':''}><h3>${esc(title)}</h3><ul class="vcols">${rows.map(x=>`<li${x.c?` style="--c:${x.c}"`:''}><div class="vc" style="height:${H+30}px"><b>${x.t||x.n}</b><i style="height:${Math.max(2,Math.round(H*x.n/m))}px"></i></div><span>${x.html||brk(x.l)}</span></li>`).join('')}</ul>${o.foot?`<p class="foot">${esc(o.foot)}</p>`:''}</div>`;
}
function tree(title,rows){
  const T=sum(rows),W=100,H=62,out=[];let x=0,y=0,w=W,h=H,q=rows.map(r=>({l:r[0],n:r[1],a:r[1]/T*W*H}));
  const worst=(row,side)=>{const s=row.reduce((a,b)=>a+b.a,0);return Math.max(...row.map(b=>Math.max(side*side*b.a/(s*s),s*s/(side*side*b.a))))};
  while(q.length){const side=Math.min(w,h),row=[q.shift()];
    while(q.length&&worst([...row,q[0]],side)<=worst(row,side))row.push(q.shift());
    const s=row.reduce((a,b)=>a+b.a,0),t=s/side;let p=0;
    row.forEach(b=>{const len=b.a/t;out.push(w>=h?{...b,x,y:y+p,w:t,h:len}:{...b,x:x+p,y,w:len,h:t});p+=len});
    if(w>=h){x+=t;w-=t}else{y+=t;h-=t}}
  if(!rows.length)return '';const m=Math.max(...rows.map(r=>r[1])),small=rows.filter(r=>r[1]/T<.06);
  return `<div><h3>${esc(title)}</h3><div class="tree">${out.map(b=>`<div style="left:${b.x}%;top:${100*b.y/H}%;width:${b.w}%;height:${100*b.h/H}%" title="${esc(b.l)}: ${b.n}"><p style="background:color-mix(in oklab,#F5A02A ${Math.round(18+82*b.n/m)}%,#fff)"><b>${b.n}</b><span>${brk(b.l)}</span></p></div>`).join('')}</div><p class="foot">Bigger boxes mean more bootcampers picked that field.${small.length?' Smallest: '+esc(small.map(r=>r[0]+' '+r[1]).join(', '))+'.':''}</p></div>`;
}
function funnel(O){
  const R=[['Joined the bootcamp',O.bootcampers,'var(--ink)'],['Replied later',O.responses,'#8A949E'],['Got an offer abroad',O.with_offer,'var(--eu)'],['Studying abroad now',O.studying_abroad,'#5DB5A8']];
  return `<div><h3>From bootcamp to university</h3><ul class="funnel">${R.map(x=>`<li><span>${x[0]}</span><div class="f"><i style="--c:${x[2]};width:${Math.max(.6,100*x[1]/O.bootcampers)}%"></i><span><b>${x[1]}</b><em>${pct(x[1],O.bootcampers)} of all</em></span></div></li>`).join('')}</ul></div>`;
}
function summary(P){
  const {a,b,d,past,fresh}=P,box=(l,v,n,k='')=>`<li class="${k}"><span>${l}</span><b>${v}</b><em>${n}</em></li>`;
  const t=!fresh?'Historical data':past?'Collective data':'Live data';
  return `<section id="sum"><div class="in"><h1>${t}, ${span(a,b)}</h1><ul class="sum">`
    +box('Applicants',d.applicants_count,'from Finland, '+span(a,b))+box('Bootcampers',d.bootcampers_count,'selected, '+span(a,b))
    +(past?box('Past offers, '+P.pastSpan,past.with_offer,`${(100*past.with_offer/past.bootcampers).toFixed(1)}% of ${past.bootcampers} bootcampers. ${past.responses} replied.`,'past'):'')
    +(fresh?box('Acceptance rate, '+fresh.span,fresh.rate||'TBD',fresh.rate?esc(fresh.note):`${fresh.responses?'Survey 3 in progress':'Waiting for Survey 3'}. ${fresh.responses} of ${fresh.bootcampers} replied.`,'fresh'):'')
    +`</ul>${past&&fresh?`<p class="note">Past offers and the ${fresh.span} acceptance rate are kept apart. Nothing from before ${LIVE} counts towards the rate.</p>`:''}</div></section>`;
}
function freshPanel(F,basic){
  const c=(n,k)=>`<i class="pd ${k}"></i>`.repeat(Math.max(0,n)),s3=survey(3,F.rows.length?F.rows[F.rows.length-1].year:0),split=F.rows.some(y=>y.status==='completed');
  return `<section class="freshsec"><div class="in"><h2>Acceptance rate, ${F.span}</h2><p class="note">${F.responses?'Only answers from these bootcampers count here. Offers are shown once everyone has replied or the survey has closed.':"No Survey 3 replies yet. The rate will use only these bootcampers' own answers."}</p>
  <ul class="key">${split?'<li><i class="pd o"></i>Got an offer</li>':''}<li><i class="pd"></i>Replied</li><li><i class="pd x"></i>No reply</li></ul>
  <ul class="coh">${F.rows.map(y=>{const w=y.status==='completed'?y.with_offer:0;return `<li><span class="y">${y.year}</span><span class="d" aria-hidden="true">${c(w,'o')}${c(y.responses-w,'')}${c(y.bootcampers-y.responses,'x')}</span><span class="s"><b>${esc(y.rate||'TBD')}.</b> ${y.responses} of ${y.bootcampers} replied. ${esc(y.detail||'')}</span></li>`}).join('')}</ul>
  ${s3.responses_count&&!basic?`<div class="two">${s3.charts.map(q=>bars(q.title,q.labels.map((l,i)=>[l,q.values[i]]),s3.responses_count)).join('')}</div>`:''}</div></section>`;
}
/* More than one year: no survey tabs, just the totals, offers by year and the five basic charts. */
function basics(P){
  const {d,past,fresh}=P,A=d.applicants_count,B=d.bootcampers_count,cities=pairs(d.cities,'city'),shown=cities.filter(c=>c[0]!=='Not specified').slice(0,10);
  const unis=pairs(d.dream_universities,'university').filter(u=>!JUNK.includes(u[0]));
  return (past?`<section><div class="in">${outcomes(past,'Past offers, '+P.pastSpan,'')}</div></section>`:'')+(fresh?freshPanel(fresh,true):'')
  +`<section><div class="in"><h2>Applicants</h2><p class="note">Based on all ${A} applicants.</p>
  <div class="two">${map(cities,A)}<div class="stack">${bars('Home city',shown,A,{show:10,rest:Math.max(0,A-sum(shown)),map:true})}${bars('Top 10 high schools',pairs(d.high_schools,'school').slice(0,10),A,{show:10})}</div></div></div></section>
  <section><div class="in"><h2>Bootcampers' plans</h2><p class="note">Based on the ${B} students selected. They could give more than one answer.</p>
  <div class="two">${bars('Dream universities',unis,B,{show:14,color:region})}<div class="stack">${bars('Study destination',pairs(d.destination_distribution,'destination'),B,{color:region})}${bars('Field of study',pairs(d.field_distribution,'field'),B)}</div></div>
  <ul class="key"><li style="--c:var(--uk)"><i></i>UK &amp; Ireland</li><li style="--c:var(--us)"><i></i>USA &amp; Canada</li><li style="--c:var(--eu)"><i></i>Mainland Europe</li><li style="--c:var(--none)"><i></i>Elsewhere or not sure</li></ul></div></section>`;
}
function render(){
  const P=picked(),{a,b,d}=P,s2=survey(2,b),one=a===b;
  $('top').innerHTML=summary(P);$('bar').hidden=$('story').hidden=!one;
  if(!one){$('caps').innerHTML=$('tabs').innerHTML='';$('main').innerHTML=basics(P);grow();return}
  const live=!!P.fresh,H=P.past,A=d.applicants_count,B=d.bootcampers_count;
  const cities=pairs(d.cities,'city'),allU=pairs(d.dream_universities,'university'),unis=allU.filter(u=>!JUNK.includes(u[0]));
  const tab=(i,w,q)=>`<button type="button" role="tab" id="t${i}" aria-controls="p${i}" aria-selected="${i===TAB}" tabindex="${i===TAB?0:-1}"><span class="n" aria-hidden="true">${i}</span><b>Survey ${i}</b><span class="w">${w}</span><span class="q">${q}</span></button>`;
  $('tabs').innerHTML=tab(1,'Before the bootcamp',A+' applicants')+tab(2,'During applications',!live?'From '+LIVE:s2.responses_count?s2.responses_count+' of '+s2.bootcampers_count+' replied':'No replies yet')+tab(3,'After offers',H?H.with_offer+' past offers':P.fresh&&P.fresh.responses?P.fresh.responses+' replied':'No replies yet');

  const cap=sum(cities.filter(c=>CAPITAL.includes(c[0]))),named=cities.filter(c=>c[0]!=='Not specified'),shown=named.slice(0,10);
  let h=`
  <section id="applied"><div class="in"><h2>Where applicants come from</h2><p class="note">Based on all ${A} applicants. Hover over or tap a city to find it on the map.</p>
  <div class="two">${map(cities,A)}<div class="stack">${bars('Home city',shown,A,{show:10,rest:Math.max(0,A-sum(shown)),map:true})}</div></div>
  <div style="margin-top:56px" class="schools">${vcols('Top 10 high schools',pairs(d.high_schools,'school').slice(0,10).map(x=>({l:x[0],n:x[1],c:'var(--amber)'})),{base:A})}</div></div></section>`;
  const reg=k=>sum(unis.filter(u=>region(u[0])===k)),regs=[['UK & Ireland','--uk'],['USA & Canada','--us'],['Mainland Europe','--eu']].map(x=>({l:x[0],n:reg(x[1]),c:`var(${x[1]})`})),topReg=[...regs].sort((x,y)=>y.n-x.n)[0],mentions=regs.reduce((x,y)=>x+y.n,0);

  if(unis.length&&!grouped(unis[0][0])){const lead=unis.filter(u=>u[1]===unis[0][1]&&!grouped(u[0])).map(u=>u[0]),many=lead.length>1;
  h+=`<section id="plans"><div class="in"><h2>${esc(list(lead))} ${many?'are the top dream universities':'is the top dream university'}</h2>
  <p class="note">${many?'Each was named':'Named'} by ${unis[0][1]} of the ${B} students selected. They could give more than one answer, so percentages can add up to more than 100%.</p>
  <ul class="key"><li style="--c:var(--uk)"><i></i>UK &amp; Ireland</li><li style="--c:var(--us)"><i></i>USA &amp; Canada</li><li style="--c:var(--eu)"><i></i>Mainland Europe</li><li style="--c:var(--none)"><i></i>Elsewhere or not sure</li></ul>
  <div class="two">${bars('Dream university',unis,B,{show:14,color:region,foot:unis.length<allU.length?'One unclear answer left out.':''})}
  <div class="stack">${donut('Where the dream universities are',regs,pct(topReg.n,mentions),topReg.l,'Share of all mentions of the universities listed here.')}${bars('Study destination',pairs(d.destination_distribution,'destination'),B,{color:region})}</div></div>
  <div style="margin-top:56px">${tree('Field of study',pairs(d.field_distribution,'field'))}</div></div></section>`}
  else h+=`<section><div class="in"><h2>No bootcamper plans yet</h2><p class="note">Dream universities, fields and destinations appear once there are enough answers to show.</p></div></section>`;
  h=`<div class="panel" role="tabpanel" id="p1" aria-labelledby="t1">${h}</div>`;

  if(!live)h+=`<div class="panel dark" role="tabpanel" id="p2" aria-labelledby="t2"><section id="during"><div class="in"><h2>No Survey 2 data for ${span(a,b)}</h2><p class="note">Survey 2 covers ${LIVE} onwards. Pick ${LIVE} to see the answers.</p></div></section></div>`;
  else if(!s2.responses_count)h+=`<div class="panel dark" role="tabpanel" id="p2" aria-labelledby="t2"><section id="during"><div class="in"><h2>No Survey 2 replies for ${b} yet</h2><p class="note">Answers appear here as bootcampers reply.</p></div></section></div>`;
  else{
    const n=s2.responses_count,ch=s2.charts.map(c=>{const r=c.labels.map((l,i)=>[l,c.values[i]]),o=r.find(x=>/^Other \(single/.test(x[0]));return{key:c.key,title:c.title,rows:r.filter(x=>x!==o),o:o?o[1]:0}});
    const by=k=>ch.find(c=>c.key===k)||{title:TITLES[k],rows:[],o:0},big=by('biggest_challenge'),dest=by('changed_destination'),uni=by('changed_universities'),cl=['var(--gold)','#fff','#7D8994'];
    h+=`<div class="panel dark" role="tabpanel" id="p2" aria-labelledby="t2"><section id="during"><div class="in"><div class="wide" style="align-items:center"><div><h2>Every Survey 2 answer so far</h2>
    <p class="note">With ${n} replies so far, this is an early signal, not a firm result.</p></div>
    ${donut('Who has replied',[{l:'Replied',n,c:cl[0]},{l:'Can reply now',n:s2.bootcampers_count-n,c:cl[1]},{l:'Survey opens later',n:s2.window?s2.window.upcoming:0,c:cl[2]}],n,'replies')}</div>
    <div class="two"><div class="wide1"><h3>Biggest challenge</h3>${units(big)}</div>
    ${!dest.rows.length?`<div><h3>Changed their study destination?</h3>${units(dest)}</div>`:donut('Changed their study destination?',[...dest.rows.map((x,i)=>({l:x[0],n:x[1],c:cl[i%3]})),...(dest.o?[{l:'Something else',n:dest.o,c:cl[2]}]:[])],dest.rows[0][1],'said '+dest.rows[0][0].toLowerCase())}</div>
    <div style="margin-top:56px">${!uni.rows.length?`<h3>Changed universities</h3>${units(uni)}`:vcols('Changed universities',uni.rows.map(x=>({l:x[0],n:x[1]})),{h:170,base:n,color:()=>'--gold',foot:uni.o?'Plus '+uni.o+' universities named only once.':''})}</div>
    <div class="two">${['changed_major','resources_used'].map(k=>`<div><h3>${esc(by(k).title)}</h3>${units(by(k))}</div>`).join('')}</div></div></section></div>`;
  }
  h+='<div class="panel" role="tabpanel" id="p3" aria-labelledby="t3">';
  if(H){
    const rep=H.years.length>1?vcols('Repliers who got an offer abroad',H.years.map(y=>({n:Math.round(100*y.with_offer/(y.responses||1)),t:pct(y.with_offer,y.responses||1),c:'var(--eu)',html:`<b style="font-size:1rem;padding:0">${y.year}</b>${y.with_offer} of ${y.responses}`})),{foot:'Few people replied each year, so one or two offers can move these a lot.'})
      :donut('Repliers who got an offer abroad',[{l:'Got an offer',n:H.with_offer,c:'var(--eu)'},{l:'No offer reported',n:H.responses-H.with_offer,c:'#C3CAD1'}],pct(H.with_offer,H.responses),H.with_offer+' of '+H.responses,'Few people replied, so one or two offers can move this a lot.');
    h+=`<section id="after"><div class="in">${outcomes(H,'Past offers, '+P.pastSpan,'')}<div class="two">${funnel(H)}${rep}</div></div></section>`;
  }
  if(live)h+=freshPanel(P.fresh);
  h+='</div>';
  $('main').innerHTML=h;show(TAB);grow();
}
