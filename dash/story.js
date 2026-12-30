/* One set of dots, many charts. Uses PA, MAP and the helpers defined in index.html. */
const STAGE=(()=>{
  const cv=$('cv'),cx=cv.getContext('2d'),story=$('story'),calm=matchMedia('(prefers-reduced-motion:reduce)');
  const INK=[32,38,45],WHITE=[255,255,255],GOLD=[252,176,64],GREY=[125,137,148],MIST=[172,196,192],UKc=[42,98,217],USc=[224,112,26],EUc=[15,138,122],NOc=[151,161,171];
  const RC={'--uk':UKc,'--us':USc,'--eu':EUc,'--none':NOc};
  const BG={gold:['#FCB040','#20262D'],ink:['#20262D','#FFFFFF'],white:['#FFFFFF','#20262D'],green:['#0A4F47','#FFFFFF']};
  const MAX=PA.ranges[YEARS[0]+'-'+YEARS[YEARS.length-1]].applicants_count||0;
  let W=0,H=0,D=1,scenes=[],cur=-1,labels=[],land=null,landA=0,labA=0,wait=0,raf=0,last=0,inView=true;
  const rnd=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
  const dots=Array.from({length:MAX},(_,i)=>({x:0,y:0,vx:0,vy:0,r:0,a:0,c:[...INK],t:{x:0,y:0,r:0,a:0,c:INK},k:.045+.05*rnd(i),d:rnd(i+999)}));

  /* layouts: each returns {t:[targets], l:[labels], land} */
  const wide=()=>W>820,pin=()=>!wide()||H<440; // pinned: the heading stays put and fades, instead of scrolling over the chart
  const cap1=c=>wide()?c:Math.min(c,30);let TX=[];
  function seat(){story.classList.toggle('pin',pin());TX.forEach((e,i)=>{const to=pin()?$('heads'):$('caps').children[i].firstElementChild;if(e.parentNode!==to)to.append(e)})}
  function box(){
    if(!wide()){const y=20+(TX[cur]?TX[cur].offsetHeight:H*.2)+24;return{x:W*.05,y,w:W*.9,h:H-y-18}} // everything below the heading
    const m=Math.max((W-1240)/2,0),x=m+(Math.min(W,1240))*.45;return{x,y:H*.08,w:W-m-48-x,h:H*.84};
  }
  function grid(n,b,cap=44){let s=wide()?cap:Math.min(cap,cap>100?cap:cap>44?34:19);while(s>3&&Math.ceil(n/Math.floor(b.w/s))*s>b.h)s-=.25;const c=Math.floor(b.w/s),h=Math.ceil(n/c)*s;
    return{s,p:Array.from({length:n},(_,i)=>[b.x+(b.w-c*s)/2+(i%c+.5)*s,b.y+(b.h-h)*(wide()?.5:.25)+(Math.floor(i/c)+.5)*s])}}
  function stacks(gs,b,cap=40){ // unit columns, filled from the bottom; rows on phones, where long names don't fit under columns
    if(!wide()&&gs.length>3||gs.some(g=>!fits(g.l,b.w/gs.length-8,11)))return lanes(gs,b,cap);
    const gw=b.w/gs.length;let z=wide()?15:13;while(z>10&&gs.some(g=>!fits(g.l,gw-8,z)))z-=.5;
    const lh=z+3,ls=gs.map(g=>wrap(g.l,gw-8,z,4)),top=34,bot=26+Math.max(...ls.map(l=>l.length))*lh,hh=b.h-top-bot,m=Math.max(...gs.map(g=>g.n));let s=Math.min(cap1(cap),gw*.88);
    const per=()=>Math.max(1,Math.floor(gw*.84/s));while(s>2.5&&Math.ceil(m/per())*s>hh)s-=.2;
    const t=[],l=[],q=per(),base=b.y+top+(wide()?hh:Math.ceil(m/q)*s+(hh-Math.ceil(m/q)*s)*.25);
    gs.forEach((g,k)=>{const c=Math.min(q,Math.max(1,g.n)),x0=b.x+gw*(k+.5)-c*s/2;
      for(let i=0;i<g.n;i++)t.push({x:x0+(i%c+.5)*s,y:base-(Math.floor(i/c)+.5)*s,r:s*.4,c:g.c(i),a:g.a==null?1:g.a});
      l.push({x:b.x+gw*(k+.5),y:base-Math.ceil(g.n/c)*s-12,s:String(g.v==null?g.n:g.v),b:1,z:wide()?24:18});
      ls[k].forEach((ln,j)=>l.push({x:b.x+gw*(k+.5),y:base+7+z+j*lh,s:ln,z}))});
    return{t,l};
  }
  function lanes(gs,b,cap){ // name, dots, number
    if(!wide()){ // phones: name and number on one line, dots underneath
      const rh=Math.min(b.h/gs.length,72),m=Math.max(...gs.map(g=>g.n)),s=Math.min(24,b.w/m,rh-24),y0=b.y+(b.h-rh*gs.length)*.3,t=[],l=[];
      gs.forEach((g,k)=>{const y=y0+rh*k+14;let z=15;while(z>11&&!one(g.l,b.w-40,z))z-=.5;
        l.push({x:b.x,y,s:g.l.replace(/ \/ /g,'/'),al:'left',z},{x:b.x+b.w,y,s:String(g.v==null?g.n:g.v),al:'right',b:1,z:17});
        for(let i=0;i<g.n;i++)t.push({x:b.x+(i+.5)*s,y:y+8+s/2,r:s*.4,c:g.c(i),a:g.a==null?1:g.a})});
      return{t,l};
    }
    const rh=Math.min(b.h/gs.length,86),lw=Math.min(b.w*.4,170),av=b.w-lw-12-44,m=Math.max(...gs.map(g=>g.n)),y0=b.y+(b.h-rh*gs.length)/2;let s=Math.min(cap,36,rh*.8);if(m<=12)s=Math.min(s,av/m);
    const per=()=>Math.max(1,Math.floor(av/s));while(s>3&&Math.ceil(m/per())*s>rh*.84)s-=.2;
    const t=[],l=[],q=per();
    gs.forEach((g,k)=>{const cy=y0+rh*(k+.5),x0=b.x+lw+12,h=Math.ceil(g.n/q);let z=14,ls;
      while((ls=wrap(g.l,lw,z,6)).length*(z+2)>rh-4&&z>10||!fits(g.l,lw,z)&&z>10)z-=.5;
      for(let i=0;i<g.n;i++)t.push({x:x0+(i%q+.5)*s,y:cy+(Math.floor(i/q)-(h-1)/2)*s,r:s*.4,c:g.c(i),a:g.a==null?1:g.a});
      l.push({x:x0+Math.min(g.n,q)*s+8,y:cy+6,s:String(g.v==null?g.n:g.v),al:'left',b:1,z:18});
      ls.forEach((ln,j)=>l.push({x:b.x,y:cy+(j-(ls.length-1)/2)*(z+2)+z*.35,s:ln,al:'left',z}))});
    return{t,l};
  }
  const face=(z,w=500)=>`${w} ${z}px "Schibsted Grotesk","Segoe UI",sans-serif`;
  const fits=(s,w,z)=>{cx.font=face(z);return s.split(' ').every(p=>cx.measureText(p).width<=w)};
  function wrap(s,w,z,max=3){cx.font=face(z);const o=[];let c='';s.split(' ').forEach(p=>{const n=c?c+' '+p:p;if(c&&cx.measureText(n).width>w){o.push(c);c=p}else c=n});o.push(c);return o.slice(0,max)}
  const one=(s,w,z)=>{cx.font=face(z);return cx.measureText(s).width<=w};
  const spot=l=>{cx.font=face(l.z,l.b?800:500);const w=cx.measureText(l.s).width,x=l.x-(l.al==='left'?0:l.al==='right'?w:w/2);return[x,l.y-l.z*.72,x+w,l.y+l.z*.1]}; // where a label sits
  function blob(n,x,y,s){return Array.from({length:n},(_,i)=>{const r=n<2?0:.56*s*Math.sqrt(i+.5),a=i*2.39996;return[x+r*Math.cos(a),y+r*Math.sin(a)]})}
  const rad=(n,s)=>.56*s*Math.sqrt(n)+s*.5;
  function finland(cities,A){
    const b=box(),room=wide()?34:66,k=Math.min((b.h-room)/MAP.h,b.w*.72/MAP.w),ox=b.x+(wide()?b.w*.16:0),oy=b.y+Math.max(0,(b.h-room-MAP.h*k)/2),sum0={};
    cities.forEach(([c,n])=>{const p=place(c);if(MAP.at[p])sum0[p]=(sum0[p]||0)+n});
    const g=Object.entries(sum0).sort((a,c)=>c[1]-a[1]).map(([c,n])=>({c,n,x:ox+MAP.at[c][0]*k,y:oy+MAP.at[c][1]*k}));
    const s=Math.max(2.6,Math.min(wide()?11:7,.1*MAP.h*k/(.56*Math.sqrt(g[0].n))));g.forEach(q=>q.r=rad(q.n,s)+1.5);
    for(let it=0;it<200;it++)for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const p=g[i],q=g[j],dx=q.x-p.x||.01,dy=q.y-p.y||-.01,d=Math.hypot(dx,dy),o=p.r+q.r-d;if(o>0){const f=p.n/(p.n+q.n);q.x+=dx/d*o*f;q.y+=dy/d*o*f;p.x-=dx/d*o*(1-f);p.y-=dy/d*o*(1-f)}}
    const t=[],l=[],z=wide()?15:12;g.forEach(q=>blob(q.n,q.x,q.y,s).forEach(p=>t.push({x:p[0],y:p[1],r:s*.42,c:GOLD,a:1})));
    const boxes=[];g.forEach(q=>{cx.font=`700 ${z}px "Schibsted Grotesk","Segoe UI",sans-serif`;const s1=q.c+' '+q.n,w=cx.measureText(s1).width;
      const opts=[[q.x+q.r+5,q.y+z*.35,'left'],[q.x-q.r-5,q.y+z*.35,'right'],[q.x,q.y+q.r+z+2,'center']];if(q===g[0])opts.unshift(opts.pop());
      for(const [lx,ly,al] of opts){const x0=al==='left'?lx:al==='right'?lx-w:lx-w/2,e=[x0-3,ly-z,x0+w+3,ly+4];
        if(e[0]<4||e[2]>W-4||e[3]>H-2||boxes.some(u=>e[0]<u[2]&&e[2]>u[0]&&e[1]<u[3]&&e[3]>u[1])||g.some(v=>v!==q&&v.x+v.r>e[0]&&v.x-v.r<e[2]&&v.y+v.r>e[1]&&v.y-v.r<e[3]))continue;
        boxes.push(e);l.push({x:lx,y:ly,s:s1,al,b:1,z});break}});
    const off=A-t.length,mx=ox+MAP.w*k,ax=Math.min(W-(wide()?120:52),mx+(b.x+b.w-mx)*.55),ay=oy+MAP.h*k*.2;
    if(off>0){blob(off,ax,ay,s).forEach(p=>t.push({x:p[0],y:p[1],r:s*.42,c:GREY,a:1}));l.push({x:ax,y:ay+rad(off,s)+z+6,s:off+' not on',b:1,z},{x:ax,y:ay+rad(off,s)+2*z+9,s:'the map',b:1,z})}
    return{t,l,land:{x:ox,y:oy,k}};
  }
  const cap=(h,first,more)=>`<div class="cap"><div class="in"><div class="txt${more?' has':''}"><h2>${h}</h2>${more||''}${first?'<a href="#main" data-skip>Skip to the charts</a>':''}</div></div></div>`;
  const lower=s=>s.replace('/',' or ');

  function build(tab,P){
    const {a,b,d}=P,A=d.applicants_count,B=d.bootcampers_count,s2=survey(2,b),rep=s2.responses_count;
    if(tab===1){
      const cities=pairs(d.cities,'city'),capN=sum(cities.filter(c=>CAPITAL.includes(c[0]))),onMap=sum(cities.filter(c=>MAP.at[place(c[0])])),dest=pairs(d.destination_distribution,'destination'),unsure=dest.length&&/^Not sure/.test(dest[0][0]);
      scenes=[
       {bg:'gold',h:`${A} students applied.<br>${B} got a place.`,f(){const g=grid(A,box());return{t:g.p.map((p,i)=>({x:p[0],y:p[1],r:g.s*.4,c:i<B?INK:WHITE,a:1})),l:[]}}},
       ...(!onMap?[]:[{bg:'ink',h:`${pct(capN,A)} live in the Helsinki region`,more:homes(cities,A),f:()=>finland(cities,A)}]),
       ...(!dest.length||grouped(dest[0][0])?[]:[{bg:'white',h:unsure?`"Not sure" is bootcampers' most common study destination`:`Bootcampers' top study destination is ${esc(dest[0][0])}`,f:()=>{const m=dest.slice(0,7),r=sum(dest.slice(m.length));const g=m.map(x=>({n:x[1],l:x[0].replace(' / Anywhere abroad',''),c:()=>RC[region(x[0])]}));if(r)g.push({n:r,l:'Others',c:()=>NOc});return stacks(g,box(),34)}}])];
    }else if(tab===2&&!P.fresh){
      scenes=[{bg:'gold',h:`No Survey 2 data for ${span(a,b)}`,f(){const g=grid(B,box(),58);return{t:g.p.map(p=>({x:p[0],y:p[1],r:g.s*.39,c:INK,a:.3})),l:[]}}}];
    }else if(tab===2&&!rep){
      scenes=[{bg:'gold',h:`No Survey 2 replies for ${b} yet`,f(){const g=grid(B,box(),58);return{t:g.p.map(p=>({x:p[0],y:p[1],r:g.s*.39,c:INK,a:.3})),l:[]}}}];
    }else if(tab===2){
      const C=k=>{const c=s2.charts.find(x=>x.key===k)||{labels:[],values:[]},r=c.labels.map((l,i)=>[l,c.values[i]]),o=r.find(x=>/^Other \(single/.test(x[0]));return{r:r.filter(x=>x!==o),o:o?o[1]:0}};
      const can=s2.bootcampers_count-rep,later=s2.window?s2.window.upcoming:0,big=C('biggest_challenge'),dst=C('changed_destination'),uni=C('changed_universities'),lead=uni.r.filter(x=>x[1]===uni.r[0][1]).map(x=>x[0]);
      const g=(q,o)=>[...q.r.map((x,i)=>({n:x[1],l:x[0].replace('/',' / '),c:()=>i?WHITE:GOLD})),...(q.o?[{n:q.o,l:o,c:()=>GREY}]:[])];
      scenes=[
       {bg:'gold',h:`${rep} of ${rep+can+later} bootcampers have replied`,f:()=>stacks([{n:rep,l:'Replied',c:()=>INK},{n:can,l:'Can reply now',c:()=>WHITE},{n:later,l:'Opens later',c:()=>GREY}],box(),56)},
       ...(!big.r.length?[]:[{bg:'ink',h:`${esc(lower(big.r[0][0]))} is the most common challenge`,f:()=>stacks(g(big,'Other, once each'),box(),74)}]),
       ...(!dst.r.length?[]:[{bg:'ink',h:/^No$/i.test(dst.r[0][0])?`${dst.r[0][1]} of ${rep} haven't changed where they want to study`:`${esc(dst.r[0][0])} is the most common answer on changing destination`,f:()=>stacks(g(dst,'Something else'),box(),74)}]),
       ...(!lead.length?[]:[{bg:'ink',h:`${esc(list(lead))} ${lead.length>1?'are':'is'} considered most now`,f:()=>{let k=Math.min(9,uni.r.length);while(k&&uni.r[k]&&uni.r[k][1]===uni.r[k-1][1])k--;const m=uni.r.slice(0,k||9),o=k?0:sum(uni.r.slice(9));/* never cut between equal numbers */return stacks([...m.map(x=>({n:x[1],l:x[0],c:()=>x[1]===uni.r[0][1]?GOLD:WHITE})),...(o?[{n:o,l:'Others',c:()=>GREY}]:[])],box(),64)}}])];
    }else{
      const O=P.past,F=P.fresh,N=O&&O.bootcampers,best=O&&[...O.years].sort((x,y)=>y.with_offer-x.with_offer)[0];
      const kind=(i,q)=>i<q.with_offer?GOLD:i<q.responses?WHITE:null;
      scenes=!O?[]:[
       {bg:'green',h:`${O.with_offer} of the ${O.responses} who replied got an offer abroad`,f(){const g=grid(N,box(),58);return{t:g.p.map((p,i)=>({x:p[0],y:p[1],r:g.s*.39,c:kind(i,O)||MIST,a:kind(i,O)?1:.28})),l:[]}}},
       {bg:'green',h:O.years.length>1?`${best.year} had the most offers: ${best.with_offer}`:`${best.with_offer} offer${best.with_offer===1?'':'s'} from ${best.responses} replies in ${best.year}`,f(){const r=stacks(O.years.map(q=>({n:q.bootcampers,v:q.with_offer+(q.with_offer===1?' offer':' offers'),l:q.year+'',c:i=>kind(i,q)||MIST})),box(),46);let j=0;O.years.forEach(q=>{for(let i=0;i<q.bootcampers;i++)r.t[j++].a=i<q.responses?1:.28});return r}},
       {bg:'green',h:O.studying_abroad?`${O.studying_abroad} ${O.studying_abroad===1?'says they are':'say they are'} studying abroad now`:'None report studying abroad yet',f(){const g=grid(N,box(),58),big=O.studying_abroad?grid(O.studying_abroad,box(),wide()?190:110):null;return{t:g.p.map((p,i)=>big&&i<O.studying_abroad?{x:big.p[i][0],y:big.p[i][1],r:big.s*.42,c:GOLD,a:1}:{x:p[0],y:p[1],r:g.s*.12,c:MIST,a:.3}),l:[]}}}];
      if(F)scenes.push({bg:'ink',h:F.rate?`${F.span} acceptance rate: ${F.rate}`:F.responses?`${F.responses} of ${F.bootcampers} have replied to Survey 3`:`${F.span} results are still to come`,f(){const g=grid(F.bootcampers,box(),74);return{t:g.p.map((p,i)=>({x:p[0],y:p[1],r:g.s*.39,c:kind(i,{with_offer:F.done?F.with_offer:0,responses:F.responses})||MIST,a:i<F.responses?1:.4})),l:[]}}});
    }
    $('heads').innerHTML='';$('caps').innerHTML=scenes.map((s,i)=>cap(s.h,!i,s.more)).join('');TX=[...$('caps').querySelectorAll('.txt')];seat();cur=-1;track();
  }
  function go(i){
    cur=i;const s=scenes[i],o=s.f();TX.forEach((c,k)=>c.classList.toggle('now',k===i));
    story.style.setProperty('--bg',BG[s.bg][0]);story.style.setProperty('--fg',BG[s.bg][1]);
    fg=BG[s.bg][1];labels=o.l;labA=0;land=o.land||land;landOn=!!o.land;wait=0;
    dots.forEach((q,k)=>{const t=o.t[k];if(t)q.t={...t,c:t.c};else if(pin())q.t={...q.t,x:q.x,y:q.y,r:0,a:0};else q.t={x:q.t.x+(rnd(k)-.5)*W*.5,y:q.t.y+(rnd(k+7)-.5)*H*.5,r:0,a:0,c:q.t.c};
      if(t&&q.a<.02&&pin()){q.x=t.x;q.y=t.y;q.r=0;q.vx=q.vy=0;q.c=[...t.c]}else if(t&&q.a<.02&&!calm.matches){const b=box();q.x=b.x+b.w/2+(rnd(k+3)-.5)*60;q.y=b.y+b.h/2+(rnd(k+5)-.5)*60}});
    if(calm.matches)dots.forEach(q=>{q.x=q.t.x;q.y=q.t.y;q.r=q.t.r;q.a=q.t.a;q.c=[...q.t.c];q.vx=q.vy=0});
    kick();
  }
  let fg='#20262D',landOn=false,path=null;
  function frame(now){
    raf=0;const p=pin(),dt=Math.max(.2,Math.min(2.2,(now-last)/16.7||1));last=now;wait+=dt;let busy=false;
    dots.forEach(q=>{
      if(wait<q.d*(p?4:16)&&!calm.matches){busy=true}else{
        const t=q.t,k=p?.024:q.k;q.vx+=(t.x-q.x)*k*dt;q.vy+=(t.y-q.y)*k*dt; // .024 glides in with hardly any overshoot
        const e=Math.min(1,(p?.16:.12)*dt);q.r+=(t.r-q.r)*e;q.a+=(t.a-q.a)*e;for(let j=0;j<3;j++)q.c[j]+=(t.c[j]-q.c[j])*e;
        if(Math.abs(t.x-q.x)+Math.abs(t.y-q.y)>.3||Math.abs(q.vx)+Math.abs(q.vy)>.05||Math.abs(t.a-q.a)>.01||Math.abs(t.r-q.r)>.05)busy=true;
      }
      const z=Math.pow(.76,dt);q.vx*=z;q.vy*=z;q.x+=q.vx*dt;q.y+=q.vy*dt;
    });
    const la=landOn?1:0;landA+=(la-landA)*(calm.matches?1:Math.min(1,(p?.2:.09)*dt));if(Math.abs(la-landA)>.01)busy=true;
    if(wait>(calm.matches?0:p?30:32)&&labA<1){labA=calm.matches?1:Math.min(1,labA+(p?.08:.05)*dt);busy=true}else if(labA<1)busy=true;
    draw();if(busy&&inView)kick();
  }
  function draw(){
    cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
    if(land&&landA>.01){cx.save();cx.globalAlpha=landA;cx.translate(land.x,land.y);cx.scale(land.k,land.k);path=path||new Path2D(MAP.d);cx.fillStyle='#39434E';cx.fill(path);cx.restore()}
    for(let i=dots.length-1;i>=0;i--){const q=dots[i];if(q.a<.01||q.r<.1)continue;cx.globalAlpha=q.a;cx.fillStyle=`rgb(${q.c[0]|0},${q.c[1]|0},${q.c[2]|0})`;cx.beginPath();cx.arc(q.x,q.y,Math.max(.1,q.r),0,7);cx.fill()}
    cx.globalAlpha=labA;cx.lineJoin='round';
    labels.forEach(l=>{cx.font=`${l.b?800:500} ${l.z}px "Schibsted Grotesk","Segoe UI",sans-serif`;cx.textAlign=l.al||'center';if(landOn){cx.strokeStyle='#20262D';cx.lineWidth=4;cx.strokeText(l.s,l.x,l.y)}cx.fillStyle=fg;cx.fillText(l.s,l.x,l.y)});
    cx.globalAlpha=1;
  }
  function kick(){if(!raf)raf=requestAnimationFrame(frame)}
  function size(){
    const bar=document.querySelector('.tabbar').offsetHeight;document.documentElement.style.setProperty('--bar',bar+'px');
    const r=cv.getBoundingClientRect();if(!r.width||r.width===W&&r.height===H)return;W=r.width;H=r.height;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;seat();if(cur>=0)go(cur);
  }
  function track(){
    const c=[...$('caps').children];if(!c.length)return;let n=0;if(pin())n=Math.max(0,Math.min(c.length-1,Math.floor((cv.getBoundingClientRect().top-story.getBoundingClientRect().top)/c[0].offsetHeight)));else c.forEach((e,i)=>{if(e.getBoundingClientRect().top<innerHeight*.55)n=i});
    if(n!==cur)go(n);const r=story.getBoundingClientRect(),q=Math.max(0,Math.min(1,-r.top/(r.height-innerHeight)));document.documentElement.style.setProperty('--p',q.toFixed(3));
  }
  addEventListener('scroll',track,{passive:true});addEventListener('resize',()=>{size();track()});
  story.addEventListener('click',e=>{if(calm.matches||e.target.closest('a'))return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;dots.forEach(q=>{const dx=q.x-x,dy=q.y-y,v=Math.hypot(dx,dy)||1,f=Math.max(0,1-v/420)*34;q.vx+=dx/v*f;q.vy+=dy/v*f});kick()});
  new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView)kick()}).observe(cv);
  document.fonts&&document.fonts.ready.then(()=>{if(cur>=0)go(cur)});
  return{build(t,P){size();build(t,P)},get info(){return{cur,n:scenes.length,shown:dots.filter(q=>q.t.a>0).length,labels:labels.map(l=>l.s),inside:dots.every(q=>!q.t.a||(q.t.x>=0&&q.t.x<=W&&q.t.y>=0&&q.t.y<=H)),home:dots.every(q=>!q.t.a||Math.hypot(q.x-q.t.x,q.y-q.t.y)<1.5),apart:(()=>{const v=dots.filter(q=>q.t.a>.5&&q.t.r>2);return v.every((p,i)=>{for(let k=i+1;k<v.length;k++)if(Math.hypot(p.t.x-v[k].t.x,p.t.y-v[k].t.y)<(p.t.r+v[k].t.r)*.8)return false;return true})})(),left:Math.min(...labels.map(l=>spot(l)[0])),clash:labels.flatMap((l,i)=>{const a=spot(l);return labels.slice(i+1).filter(m=>{const c=spot(m);return a[0]<c[2]&&a[2]>c[0]&&a[1]<c[3]&&a[3]>c[1]}).map(m=>l.s+' / '+m.s)}),off:labels.filter(l=>{const a=spot(l);return a[0]<0||a[2]>W}).map(l=>l.s),high:Math.min(...labels.map(l=>l.y-l.z),...dots.filter(q=>q.t.a>0).map(q=>q.t.y-q.t.r)),low:Math.max(0,...labels.map(l=>l.y+4),...dots.filter(q=>q.t.a>0).map(q=>q.t.y+q.t.r)),lab:labels.every(l=>l.y>8&&l.y<H)}},go,settle(){for(let i=0;i<400;i++)frame(last+16.7);cancelAnimationFrame(raf);raf=0}};
})();
/* charts below the story grow in as they arrive */
const GROW=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pre');GROW.unobserve(e.target)}}),{threshold:.12});
function grow(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('#main .two>*,#main .in>div:not(.two):not(.trend):not(.wide)').forEach(e=>{e.classList.add('grow','pre');GROW.observe(e)})}
