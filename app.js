import { createClient } from '@supabase/supabase-js';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const BRANCHES=['AIML','AIDS','CSE','ECE','Mech','MBA'];const SPORTS=['Volleyball','Throwball','Badminton','Basketball','Cricket','Athletics','Football','Other'];const KEY='championship-v1';const defaultState={settings:{title:'THE CHAMPIONSHIP',college:'Inter-Branch Sports Portal',season:'2025–26',points:{1:30,2:20,3:15,4:10}},events:[],results:[],adjustments:[],announcements:[],season:'current'};let state=structuredClone(defaultState),admin=false,ready=false,busy=false;let page='dashboard';let filters={sport:'',gender:''};
function toast(s){let e=document.querySelector('#toast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2400)}function pointsFor(event){
  const sport=event?.sport||'';
  return /^Athletics(?: - |$)/i.test(sport)
    ? state.settings.athleticsPoints??state.settings.points
    : state.settings.points;
}
function totals(){const eventsById=new Map(state.events.map(e=>[e.id,e]));let t=Object.fromEntries(BRANCHES.map(b=>[b,{branch:b,points:0,placements:[0,0,0,0],medals:{gold:0,silver:0,bronze:0},bonus:0,penalty:0}]));state.results.forEach(r=>{const scale=pointsFor(eventsById.get(r.eventId));r.places.forEach((b,i)=>{if(b&&t[b]){t[b].points+=Number(scale[i+1]??defaultState.settings.points[i+1]);t[b].placements[i]++}});(r.players||[]).forEach(p=>{if(t[p.branch]&&p.medal)t[p.branch].medals[p.medal]++})});state.adjustments.forEach(a=>{if(t[a.branch]){t[a.branch].points+=Number(a.points);if(a.points>=0)t[a.branch].bonus+=Number(a.points);else t[a.branch].penalty+=Math.abs(Number(a.points))}});return Object.values(t).sort((a,b)=>b.points-a.points||BRANCHES.indexOf(a.branch)-BRANCHES.indexOf(b.branch))}function el(s){return document.querySelector(s)}
const destinations=[
  ['dashboard','Home','M3 10L12 3l9 7v11h-6v-7H9v7H3Z'],
  ['events','Events','M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2'],
  ['results','Results','M3 20V10h6v10 M9 20V4h6v16 M15 20V13h6v7 M2 20h20'],
  ['race','Race','M3 19l7-8 4 3 7-9 M14 5h7v7'],
  ['champions','Champions','M7 4h10v5a5 5 0 0 1-10 0Z M7 6H3q0 6 5 6 M17 6h4q0 6-5 6 M12 14v6 M7 21h10'],
  ['branches','Branches','M9 3h6v5H9z M12 8v5 M5 16v-3h14v3 M2 16h6v5H2z M16 16h6v5h-6z'],
  ['announcements','News','M3 9h5l12-5v16L8 15H3z M8 9v6 M5 15l2 6h4l-2-6'],
  ['settings','Settings','M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['points','Points','M4 7h4m4 0h8 M4 17h8m4 0h4 M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M12 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0']
];
function nav(){
  const icon=path=>`<span class="orb"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg></span>`;
  const buttons=destinations.filter(([id])=>!['settings','points'].includes(id)||(admin&&ready)).map(([id,label,path])=>
    `<button class="${page===id?'active':''}" data-page="${id}" ${page===id?'aria-current="page"':''}>${icon(path)}${label}</button>`);
  return `<nav class="nav" aria-label="Main navigation">${buttons.join("")}</nav>`;
}
let accountId=null, guest=false, checkingSession=Boolean(supabase);
function collegeLogo(){
  return '<div class="college-seal"><img src="/smvitm.jpg" width="554" height="554" alt="SMVITM"></div>';
}
function layout(content){return `<div class="shell">${nav()}<main class="main">${collegeLogo()}<header class="top"><div><div class="eyebrow">${admin?"Admin dashboard":guest?"Guest dashboard · Read only":"Student dashboard · Read only"} · ${state.settings.college} · Season ${state.settings.season}</div><h1 class="h1">${pageTitle()}</h1></div><div class="actions"><button class="btn" id="projector">FULL SCREEN DISPLAY</button><button class="btn primary" id="admin">${guest?'Exit guest mode':'Sign out'}</button></div></header>${ready?'':'<p role="status">'+statusText+'</p>'}${content}</main></div>`}function pageTitle(){return ({dashboard:'WHO IS LEADING THE CHAMPIONSHIP RIGHT NOW?',events:admin?'Event Management':'Events',results:'Sports-wise Results',race:'Championship Race',champions:'Overall Champions',branches:'Branch Statistics',announcements:'Announcements',settings:'Settings',points:'Point Distribution'})[page]}
function dashboardActions(){
  if(!accountId&&!guest)return '';
  const links=admin?[['events','Manage events & results'],['announcements','Announcements'],['points','Point Distribution'],['settings','Settings']]:[['events','View events'],['results','View results'],['branches','Branch statistics']];
  return '<div class="actions" style="margin-bottom:16px">'+links.map(([target,label])=>'<button class="btn" data-page="'+target+'">'+label+'</button>').join('')+'</div>';
}
function dashboard(){let t=totals(),leader=t[0],events=state.events.filter(e=>e.status==='Completed').length;return `${dashboardActions()}<section class="grid cards"><div class="card leader"><div><div class="eyebrow">CURRENT OVERALL LEADER</div><div class="metric">${leader.branch}</div><div class="muted">${leader.points} points · ${leader.points-(t[1]?.points||0)} point lead</div></div><div class="trophy">🏆</div></div><div class="card"><div class="label">Completed events</div><div class="metric">${events}</div></div><div class="card"><div class="label">Total medals</div><div class="metric">${t.reduce((n,x)=>n+x.medals.gold+x.medals.silver+x.medals.bronze,0)}</div></div></section><div class="card table-card" style="margin-top:16px"><div class="top"><div><div class="eyebrow">Combined leaderboard</div><div class="muted">Men, Women and Mixed events contribute to one championship total.</div></div><div class="muted">Updated ${new Date().toLocaleString()}</div></div>${leaderboard(t)}</div>`}function leaderboard(t){return `<table class="table"><thead><tr><th>#</th><th>Branch</th><th>Points</th><th>Progress</th><th>Gold</th><th>Silver</th><th>Bronze</th></tr></thead><tbody>${t.map((x,i)=>`<tr><td class="rank ${i<3?['gold','silver','bronze'][i]:''}">${i+1}</td><td><b>${x.branch}</b></td><td><b>${x.points}</b></td><td><div class="bar"><i style="width:${Math.max(0,x.points/(t[0]?.points||1)*100)}%"></i></div></td><td>${x.medals.gold}</td><td>${x.medals.silver}</td><td>${x.medals.bronze}</td></tr>`).join('')}</tbody></table>`}
function events(){
  const manage=admin&&ready;
  const toolbar=manage?'<button class="btn primary" id="addEvent">+ Add event</button>'
    :admin?'<button class="btn" id="retryEvents">Retry loading events</button>'
    :'<span class="muted">Read only · Only admins can add or delete events.</span>';
  return `<section class="event-list">
    <div class="actions">${toolbar}</div>
    ${state.events.map(e=>`<article class="card event-row">
      <div>
        <div class="event-meta"><span class="badge ${e.status==='Completed'?'done':''}">${e.status}</span> ${e.date||''}${e.endDate&&e.endDate!==e.date?' – '+e.endDate:''}</div>
        <h2>${e.name}</h2>
        <div>${e.sport} · ${e.type} · ${e.gender}</div>
        ${e.description?'<p class="muted">'+e.description+'</p>':''}
      </div>
      ${manage?`<div class="actions">
        <button class="btn" data-result="${e.id}">${state.results.some(r=>r.eventId===e.id)?'Edit results':'Enter results'}</button>
        <button class="btn danger" data-delete-event="${e.id}">Delete event</button>
      </div>`:''}
    </article>`).join('')||(ready?'<div class="card muted">No events yet.</div>':'')}
  </section>`;
}
function modal(type,id){let e=state.events.find(x=>x.id===id);if(type==='event')return `<div class="modal"><form class="modalbox" id="eventForm"><div class="top"><h2>Add event</h2><button type="button" class="btn" data-close>×</button></div><div class="formgrid"><div class="field"><label>Event name</label><input name="name" required></div><div class="field"><label for="eventSport">Sport</label><select id="eventSport" name="sport">${SPORTS.map(x=>`<option>${x}</option>`).join('')}</select><label class="hidden" id="customSportField">Sport name<input id="customSport" placeholder="Enter sport name" disabled required pattern=".*\\S.*"></label><label class="hidden" id="disciplineField">Athletics discipline<input id="discipline" placeholder="Example: 100 m sprint or long jump" disabled required pattern=".*\\S.*"></label></div><div class="field"><label for="eventFrom">From date</label><input id="eventFrom" name="date" type="date" required></div><div class="field"><label for="eventTo">To date</label><input id="eventTo" name="endDate" type="date" required></div><div class="field"><label>Type</label><select name="type"><option>Individual</option><option>Team</option></select></div><div class="field"><label>Gender</label><select name="gender"><option>Men</option><option>Women</option><option>Mixed</option></select></div><div class="field"><label>Status</label><select name="status"><option>Upcoming</option><option>Ongoing</option><option>Completed</option></select></div><div class="field span2"><label>Description</label><textarea name="description"></textarea></div></div><button class="btn primary">Save event</button></form></div>`;return `<div class="modal"><form class="modalbox" id="resultForm" data-event-id="${id}"><div class="top"><h2>Enter results · ${e.name}</h2><button type="button" class="btn" data-close>×</button></div><p class="muted">Select each branch once. Points are awarded automatically.</p><div class="formgrid">${[1,2,3,4].map(i=>`<div class="field"><label>${i===1?'🥇':i===2?'🥈':i===3?'🥉':'4th'} place (${pointsFor(e)[i]} pts)</label><select name="p${i}" ${i===1?"required":""}><option value="">Select branch</option>${BRANCHES.map(b=>`<option>${b}</option>`).join('')}</select></div>`).join('')}<div class="field span2"><label for="players">Players (optional)</label><span class="muted">Leave blank to award branch points only. Add one player per line for individual records.</span><textarea id="players" rows="4" name="players" placeholder="Name | Branch | Men or Women"></textarea></div></div><button class="btn primary">Save results</button></form></div>`}
function results(){return `<div class="actions"><button class="btn primary" id="chooseEvent">Enter Results</button></div><div class="filters"><select id="sportFilter"><option value="">All sports</option>${[...new Set([...SPORTS,...state.events.map(e=>e.sport).filter(Boolean)])].map(x=>`<option ${filters.sport===x?'selected':''}>${x}</option>`).join('')}</select><select id="genderFilter"><option value="">All genders</option><option ${filters.gender==='Men'?'selected':''}>Men</option><option ${filters.gender==='Women'?'selected':''}>Women</option><option ${filters.gender==='Mixed'?'selected':''}>Mixed</option></select></div><div class="card table-card"><table class="table"><thead><tr><th>Event</th><th>Sport</th><th>Gender</th><th>1st</th><th>2nd</th><th>3rd</th><th>4th</th></tr></thead><tbody>${state.results.filter(r=>{let e=state.events.find(x=>x.id===r.eventId);return e&&(!filters.sport||e.sport===filters.sport||(filters.sport==='Athletics'&&e.sport.startsWith('Athletics - ')))&&(!filters.gender||e.gender===filters.gender)}).map(r=>{let e=state.events.find(x=>x.id===r.eventId);return `<tr><td>${e.name}</td><td>${e.sport}</td><td>${e.gender}</td>${r.places.map(x=>`<td>${x||'—'}</td>`).join('')}</tr>`}).join('')||`<tr><td colspan="7" class="empty">No results match these filters.</td></tr>`}</tbody></table></div>`}
function race(){let t=totals(),max=Math.max(...t.map(x=>x.points),1);return `<div class="card"><div class="eyebrow">Season progression</div><div class="chart">${t.map(x=>`<div class="barcol"><i style="height:${Math.max(5,x.points/max*170)}px"></i>${x.branch}<br>${x.points} pts</div>`).join('')}</div></div><div class="card table-card" style="margin-top:16px">${leaderboard(t)}</div>`}function champions(){let t=totals();return `<div class="card leader" style="min-height:220px"><div><div class="eyebrow">Final champion · determined automatically</div><div class="metric">${t[0].branch}</div><div class="muted">${t[0].points} points · congratulations!</div></div><div class="trophy">🏆</div></div><div class="card table-card" style="margin-top:16px">${leaderboard(t)}</div>`}function branches(){let t=totals();return `<div class="grid cards">${t.map((x,i)=>`<div class="card"><div class="eyebrow">#${i+1} · ${x.branch}</div><div class="metric">${x.points}</div><div class="muted">G ${x.medals.gold} · S ${x.medals.silver} · B ${x.medals.bronze}</div><hr style="border-color:var(--line);border-width:1px 0 0;margin:18px 0"><div class="muted">Placements: ${x.placements.join(' · ')}</div><div class="muted">Bonus ${x.bonus} · Penalty ${x.penalty}</div></div>`).join('')}</div>`}
function announcements(){return `<div class="actions"><button class="btn primary" id="addAnnouncement">+ Publish announcement</button></div><div class="grid" style="margin-top:16px">${state.announcements.map(a=>`<div class="card"><div class="eyebrow">${a.date}</div><h2>${a.title}</h2><p class="muted">${a.body}</p></div>`).join('')||'<div class="card empty">No announcements published.</div>'}</div>`}function pointFields(prefix,title,scale){
  return `<fieldset class="score-group"><legend>${title}</legend>
    ${['1st','2nd','3rd','4th'].map((label,i)=>`<label class="field">${label} place
      <input name="${prefix}${i+1}" type="number" required min="0" step="1" value="${Number(scale[i+1])}">
    </label>`).join('')}
  </fieldset>`;
}
function readScale(data,prefix){
  return Object.fromEntries([1,2,3,4].map(i=>[i,Number(data.get(prefix+i))]));
}
function pointDistribution(){return `<div class="card"><form id="pointsForm" class="formgrid">
  <p class="span2 muted">Changes apply to all results this season, including previous events. Both groups count toward the same leaderboard.</p>
  ${pointFields('p','All other sports',state.settings.points)}
  ${pointFields('a','Athletics',state.settings.athleticsPoints??state.settings.points)}
  <button class="btn primary span2">Save point distribution</button></form></div>`}
function settings(){return `<div class="card"><form id="settingsForm" class="formgrid">
  <div class="eyebrow span2">College and season details</div><div class="field"><label>College name</label><input name="college" value="${state.settings.college}"></div><div class="field"><label>Championship title</label><input name="title" value="${state.settings.title}"></div><div class="field"><label>Season / year</label><input name="season" value="${state.settings.season}"></div><button class="btn primary span2">Save settings</button></form></div><div class="card" style="margin-top:16px"><div class="eyebrow">Reports & archive</div><p class="muted">Download a live CSV report or archive the current season snapshot.</p><button class="btn" id="csv">Export CSV</button> <button class="btn" id="archive">Archive season</button></div>`}
function saveConfiguration(event){
  event.preventDefault();
  if(!admin||!ready)return;
  const f=new FormData(event.target);
  const scoring=event.target.id==='pointsForm';
  const changes=scoring?{points:readScale(f,'p'),athleticsPoints:readScale(f,'a')}:
    {college:f.get('college').trim(),title:f.get('title').trim(),season:f.get('season').trim()};
  if(!scoring&&Object.values(changes).some(value=>!value))return toast('Fill in all college and season details.');
  const update={settings:{...state.savedSettings,...changes}};
  if(!scoring)update.name=changes.season;
  write(()=>supabase.from('seasons').update(update).eq('id',state.season).select().single());
}
function render(){
  if(checkingSession){
    el('#app').innerHTML='<main class="login-page" role="status">' + collegeLogo() + 'Checking your session…</main>';
    return;
  }
  if(!accountId&&!guest)return showLogin();
  if(['settings','points'].includes(page)&&(!admin||!ready))page='dashboard';
  let content=page==='dashboard'?dashboard():page==='events'?events():page==='results'?results():page==='race'?race():page==='champions'?champions():page==='branches'?branches():page==='announcements'?announcements():page==='points'?pointDistribution():settings();el('#app').innerHTML=layout(content);
if(!admin||!ready)document.querySelectorAll('[data-page="settings"],#addEvent,#chooseEvent,[data-result],[data-delete-event],#addAnnouncement').forEach(x=>x.remove());
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page=b.dataset.page;render();window.scrollTo(0,0)});bind()}function bind(){el('#retryEvents')?.addEventListener('click',refresh);el('#projector')?.addEventListener('click',()=>{el('#app').insertAdjacentHTML('beforeend',`<div class="projector"><button class="btn close" data-close>Close</button>${collegeLogo()}<div class="eyebrow" style="text-align:center">${state.settings.college} · ${state.settings.season}</div><h1>WHO IS LEADING THE CHAMPIONSHIP RIGHT NOW?</h1>${leaderboard(totals())}<p class="muted" style="text-align:center">Last updated ${new Date().toLocaleString()}</p></div>`)});el('#addEvent')?.addEventListener('click',()=>{el('#app').insertAdjacentHTML('beforeend',modal('event'))});el('#chooseEvent')?.addEventListener('click',()=>{page='events';render();if(!state.events.length)el('#addEvent').click()});document.querySelectorAll('[data-delete-event]').forEach(b=>b.onclick=()=>{if(confirm('Delete '+b.closest('article').querySelector('h2').textContent+' and all its results? This cannot be undone.')){write(()=>supabase.from('events').delete().eq('id',b.dataset.deleteEvent).select().single())}});el('#sportFilter')?.addEventListener('change',e=>{filters.sport=escapeText(e.target.value);render()});el('#genderFilter')?.addEventListener('change',e=>{filters.gender=e.target.value;render()});el('#settingsForm,#pointsForm')?.addEventListener('submit',saveConfiguration);el('#csv')?.addEventListener('click',()=>{let csv='Rank,Branch,Points,Gold,Silver,Bronze\n'+totals().map((x,i)=>`${i+1},${x.branch},${x.points},${x.medals.gold},${x.medals.silver},${x.medals.bronze}`).join('\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='championship-report.csv';a.click()});el('#archive')?.addEventListener('click',()=>{let old=JSON.parse(localStorage.getItem(KEY+'-archive')||'[]');old.push({season:state.settings.season,archivedAt:new Date().toISOString(),state});localStorage.setItem(KEY+'-archive',JSON.stringify(old));toast('Season archived with history')});el('#addAnnouncement')?.addEventListener('click',()=>{let title=prompt('Announcement title');if(!title)return;let body=prompt('Announcement text')||'';write(()=>supabase.from('announcements').insert({title,body,season_id:state.season}))})}
document.addEventListener('click',event=>{const close=event.target.closest('[data-close]');if(close){const layer=close.closest('.modal,.projector');if(layer)layer.remove()}});
document.addEventListener('click',event=>{
  if(!accountId&&!guest){
    if(event.target.closest('#adminLogin'))return showLogin(true);
    if(event.target.closest('#backLogin'))return showLogin();
    if(event.target.closest('#guest')){
      guest=true;
      page='dashboard';
      render();
      if(supabase)refresh();
    }
    return;
  }
  if(guest&&event.target.closest('#admin')){
    guest=false;
    version++;
    ready=false;
    page='dashboard';
    state=structuredClone(defaultState);
    filters={sport:'',gender:''};
    render();
    return;
  }
  if(event.target.closest('#admin')&&accountId){
    return supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error)toast(error.message)});
  }
  if(!admin||!ready)return;
  const button=event.target.closest('[data-result]');
  if(!button)return;
  const id=button.dataset.result;
  el('#app').insertAdjacentHTML('beforeend',modal('result',id));
  const form=el('#resultForm');
  const prior=state.results.find(r=>r.eventId===id);
  if(prior){
    prior.places.forEach((b,i)=>form.elements['p'+(i+1)].value=b||'');
    form.elements.players.value=(prior.players||[]).map(p=>[p.name,p.branch,p.gender].join(' | ')).join('\n');
    form.querySelector('.primary').textContent='Update results';
  }
});
document.addEventListener('change',event=>{
  if(event.target.id==='eventSport'){
    for(const [sport,id] of [['Other','customSport'],['Athletics','discipline']]){
      const input=el('#'+id);
      input.disabled=event.target.value!==sport;
      el('#'+id+'Field').classList.toggle('hidden',input.disabled);
      if(!input.disabled)input.focus();
    }
    return;
  }
  if(event.target.id!=='eventFrom')return;
  const end=el('#eventTo');
  const start=event.target.value;
  if(!end.value||end.value===end.min||end.value<start)end.value=start;
  end.min=start;
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if(form.id==='login'){event.preventDefault();signIn(form);return}
  if(!['eventForm','resultForm'].includes(form.id))return;
  event.preventDefault();
  const data=new FormData(form);
  if(form.id==='eventForm'){
    const item={...Object.fromEntries(data),id:crypto.randomUUID()};
    if(item.sport==='Athletics'){
      const discipline=el('#discipline').value.trim();
      if(!discipline)return toast('Enter an athletics discipline.');
      item.sport='Athletics - '+discipline;
    }else if(item.sport==='Other'){
      const sport=el('#customSport').value.trim();
      if(!sport)return toast('Enter a sport name.');
      item.sport=SPORTS.find(x=>x.toLowerCase()===sport.toLowerCase())||sport;
    }
    const {date,endDate,type,...rest}=item;
    if(!date||!endDate||endDate<date)return toast('To date must be on or after From date.');
    if(endDate!==date)rest.event_end_date=endDate;
    write(()=>supabase.from('events').insert({...rest,event_date:date,event_type:type,season_id:state.season}));
  }else{
    const id=form.dataset.eventId;
    const item=state.events.find(e=>e.id===id);
    if(!item)return toast('Event missing. Reopen Events.');
    const places=[1,2,3,4].map(i=>data.get('p'+i));
    const selected=places.filter(Boolean);
    if(!places[0]||selected.some((b,i)=>places[i]!==b)||new Set(selected).size!==selected.length)
      return toast('Choose distinct branches in order starting with first place.');
    const players=[];
    for(const line of data.get('players').trim().split(/\r?\n/)){
      if(!line.trim())continue;
      const [name,code,sex,...extra]=line.split('|').map(x=>x.trim());
      const branch=selected.find(b=>b.toLowerCase()===code?.toLowerCase());
      const gender=['Men','Women'].find(g=>g.toLowerCase()===sex?.toLowerCase());
      if(!name||!branch||!gender||extra.length||(item.gender!=='Mixed'&&gender!==item.gender))
        return toast('Use Name | Placed branch | Men or Women, matching the event.');
      if(players.some(p=>p.branch===branch&&(item.type==='Individual'||p.name.toLowerCase()===name.toLowerCase())))
        return toast('Check duplicate players or individual entries.');
      players.push({name,branch,gender,medal:['gold','silver','bronze'][places.indexOf(branch)]||''});
    }
    write(()=>supabase.rpc('portal_results',{eid:id,places:selected,roster:players}),true);
  }
});
let statusText='Loading championship…';
const escapeText=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function query(request){
  const {data,error}=await request;
  if(error)throw error;
  return data;
}
let version=0;
async function refresh(){
  const ticket=++version;
  try{
    const season=await query(supabase.from('seasons').select('*').eq('active',true).single());
    const rows=(table,fields='*')=>query(supabase.from(table).select(fields).eq('season_id',season.id).order('created_at',{ascending:false}));
    const [events,adjustments,news]=await Promise.all([
      rows('events','*,results(placement,branches(code),result_players(players(name,gender)))'),
      rows('adjustments','*,branches(code)'),rows('announcements'),
    ]);
    if(ticket!==version)return;
    const next=structuredClone(defaultState);
    next.season=season.id;
    next.savedSettings=season.settings??{};
    Object.assign(next.settings,next.savedSettings);
    next.settings.season=escapeText(season.name);
    for(const k of ['college','title'])next.settings[k]=escapeText(next.settings[k]);
    for(const e of events){
      next.events.push({id:e.id,date:e.event_date,endDate:e.event_end_date,type:escapeText(e.event_type),name:escapeText(e.name),sport:escapeText(e.sport),gender:escapeText(e.gender),description:escapeText(e.description),status:escapeText(e.status)});
      if(!e.results.length)continue;
      const places=Array(4).fill(''),players=[];
      for(const r of e.results){
        const branch=r.branches.code;
        places[r.placement-1]=branch;
        for(const {players:p} of r.result_players)players.push({...p,branch,medal:['gold','silver','bronze'][r.placement-1]});
      }
      next.results.push({eventId:e.id,places,players});
    }
    next.adjustments=adjustments.map(a=>({...a,branch:a.branches.code}));
    next.announcements=news.map(a=>({title:escapeText(a.title),body:escapeText(a.body),date:new Date(a.created_at).toLocaleDateString()}));
    state=next;
    ready=true;
  }catch(err){
    if(ticket!==version)return;
    ready=false;
    statusText='Database unavailable. Check Supabase permissions and schema.';
    if(page!=='events')page='dashboard';
  }
  render();
}
async function write(request,results=false){
  if(!admin||!ready||busy)return;
  busy=true;
  try{
    await query(request());
    if(results){filters={sport:'',gender:''};page='results'}
    await refresh();
    toast(ready?'Saved':'Saved. Reload to reconnect.');
  }catch(err){toast(err.message?.includes('event_end_date')?'Run optional-players.sql in Supabase to enable date ranges.':err.message==='Missing player'?'Apply optional-players.sql in Supabase to save without players.':err.message||'Unable to save')}
  finally{busy=false}
}
function showLogin(credentials=false){
  if(!credentials){
    el('#app').innerHTML=`<main class="login-page">
      <section class="modalbox" id="login">
        ${collegeLogo()}<div class="eyebrow">The Championship</div>
        <h2>Inter-Branch Sports Portal</h2>
        <button class="btn primary" id="adminLogin">Continue as Admin</button>
        <button class="btn" id="guest">Continue as Guest</button>
        <p class="muted">Guests can view standings, events and results without signing in.</p>
      </section></main>`;
    return;
  }
  el('#app').innerHTML=`<main class="login-page">
    <form class="modalbox" id="login" novalidate>
      ${collegeLogo()}<div class="eyebrow">The Championship</div>
      <h2 id="loginTitle">Sign in</h2>
      <p class="muted">Sign in with your portal account. Only administrators can make changes.</p>
      <label class="field">Email<input type="email" autocomplete="username" name="email" required></label>
      <label class="field">Password<input type="password" autocomplete="current-password" name="password" required></label>
      <p role="alert" style="color:var(--red)"></p>
      <button type="submit" class="btn primary">Sign in</button>
      <button class="btn" type="button" id="backLogin">Back</button>
    </form></main>`;
  el('#login input')?.focus();
}
async function signIn(form){
  const button=form.querySelector('[type=submit]');
  const message=form.querySelector('[role=alert]');
  if(!supabase)return message.textContent='Supabase configuration missing';
  if(button.disabled)return;
  const email=form.elements.email.value.trim();
  const password=form.elements.password.value;
  if(!email||!form.elements.email.validity.valid)return message.textContent='Enter a valid email.';
  if(!password)return message.textContent='Enter your password.';
  message.textContent='';
  button.disabled=true;
  button.textContent='Signing in…';
  try{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error){
      message.textContent=error.code==='invalid_credentials'
        ? 'Email or password incorrect. Use your portal account created in Supabase Authentication.'
        : error.message;
      return;
    }

    toast(data.user.app_metadata?.role==='admin'?'Signed in as administrator':'Signed in as student');
  }catch{
    message.textContent='Unable to reach Supabase. Check your connection and try again.';
  }finally{
    button.disabled=false;
    button.textContent='Sign in';
  }
}
render();
function applySession(event,session){
    const nextId=session?.user?.id??null;
    const nextAdmin=Boolean(nextId)&&session.user.app_metadata?.role==='admin';
    if(event!=='INITIAL_SESSION'&&nextId===accountId&&nextAdmin===admin)return;
    guest=false;
    accountId=nextId;
    admin=nextAdmin;
    page='dashboard';
    ready=false;
    statusText='Loading championship…';
    checkingSession=false;
    if(!accountId)state=structuredClone(defaultState);
    version++;
    render();
    if(accountId)setTimeout(refresh,0);
}
if(supabase){
  supabase.auth.onAuthStateChange(applySession);
  setInterval(()=>{if((accountId||guest)&&!admin&&!el('.modal,.projector'))refresh()},30000);
}else{statusText='Supabase configuration missing';render()}

