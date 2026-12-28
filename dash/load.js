/* Loads the data, then the page. On this PC it asks the API; on the public site it reads the exported data files. */
(async()=>{
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),api='http://localhost:5000/api/multi-year/';
  let updated='';
  const get=async(url,file)=>{const u=local?api+url:'data/'+file+'.json';let r;for(let i=0;;i++){try{r=await fetch(u,{cache:'no-store'});break}catch(e){if(i>3)throw e;await new Promise(w=>setTimeout(w,250*(i+1)))}} // small local servers can drop a request
    if(!r.ok)throw Error('HTTP '+r.status);if(!local&&file==='config'){const m=r.headers.get('last-modified');if(m)updated=new Date(m).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}return r.json()};
  try{
    const c=await get('config','config'),years=c.years.slice().sort(),live=c.live_start_year||Math.max(...years)+1,ranges={};
    const pairs=years.flatMap(a=>years.filter(b=>b>=a).map(b=>[a,b]));
    const survey=n=>get('survey/'+n,'survey-'+n).catch(()=>null);
    const [s2,s3]=await Promise.all([survey(2),survey(3),...pairs.map(async([a,b])=>{ranges[a+'-'+b]=await get('range/dashboard?start_year='+a+'&end_year='+b,'range-'+a+'-'+b)})]);
    window.PA={years,live,ranges,survey2:s2,survey3:s3,updated};
    for(const f of ['app','story','start'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src='dash/'+f+'.js';s.onload=ok;s.onerror=()=>no(Error(f+'.js'));document.body.append(s)});
  }catch(e){
    document.getElementById('top').innerHTML='<section><div class="in"><h1>The data could not be loaded</h1><p class="note"></p></div></section>';
    document.querySelector('#top .note').textContent=(local?'Start the API with "python run_api.py", then refresh. ':'Refresh the page to try again. ')+'('+e.message+')';
  }
})();
