import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const handlers={},root={},removed=[]
const context=vm.createContext({structuredClone,setTimeout:()=>{},supabase:null,
  FormData:class{constructor(form){this.form=form}get(k){return this.form[k]||''}},
  document:{querySelector:k=>k==='#app'?root:null,querySelectorAll:k=>k.includes('#addEvent')?[{remove:()=>removed.push(k)}]:[],
    addEventListener:(name,fn)=>handlers[name]=fn}})
const run=src=>vm.runInContext(src,context)
run(readFileSync('app.js','utf8').split('\n').slice(4).join('\n'))
assert.match(root.innerHTML,/id="login"/)
assert.doesNotMatch(root.innerHTML,/Combined leaderboard/)
assert.match(root.innerHTML,/Continue as Admin/)
assert.match(root.innerHTML,/Continue as Guest/)
assert.doesNotMatch(root.innerHTML,/type="password"/)
const click=id=>handlers.click({target:{closest:selector=>selector===id}})
click('#adminLogin')
assert.match(root.innerHTML,/type="password"/)
click('#backLogin')
click('#guest')
assert.match(root.innerHTML,/Guest dashboard/)
assert.equal(run('admin'),false)
run('ready=true;write(()=>{throw Error("guest write")})')
click('#admin')
assert.match(root.innerHTML,/Continue as Guest/)
run("accountId='student';render()")
assert.ok(removed.length)
assert.match(root.innerHTML,/Student dashboard/)
run("ready=true;state.events=[{id:'1'},{id:'2',gender:'Men',type:'Team'}];let calls=[];write=fn=>{if(admin)fn()};supabase={rpc:(name,args)=>calls.push(args)}")
function submit(branch){
  handlers.submit({preventDefault(){},target:{id:'resultForm',dataset:{eventId:'2'},p1:branch,players:'A | '+branch+' | Men\nB | '+branch+' | Men'}})
}
submit('AIML')
assert.equal(run('calls.length'),0)
run('admin=true')
submit('AIML')
submit('ECE')
assert.equal(run('calls[0].eid'),'2')
assert.equal(run('calls[1].places[0]'),'ECE')
assert.equal(run('calls[0].roster.length'),2)
run("state.results=['AIML','CSE','ECE'].map(b=>({places:[b],players:calls[0].roster.map(p=>({...p,branch:b}))}));state.adjustments=[{branch:'AIML',points:5},{branch:'CSE',points:-3}]")
assert.equal(run("totals().map(x=>x.branch+x.points).join()"),'AIML35,ECE30,CSE27,AIDS0,Mech0,MBA0')
assert.equal(run('totals()[0].medals.gold'),2)
run("state.results[0].places=['MBA']")
assert.equal(run("totals().find(x=>x.branch==='AIML').points"),5)
run('state.results.shift()')
assert.equal(run("totals().find(x=>x.branch==='MBA').points"),0)

const button={},message={}

context.form={
  elements:{email:{value:'admin@example.org',validity:{valid:true}},password:{value:'test'}},
  querySelector:q=>q==='[type=submit]'?button:message,
}
run("supabase.auth={signInWithPassword:async()=>({error:{code:'invalid_credentials'}})}")
await run('signIn(form)')
assert.match(message.textContent,/incorrect/)
assert.equal(button.disabled,false)
run(`toast=()=>{};
  const user={id:'1',app_metadata:{role:'student'},user_metadata:{role:'admin'}};
  supabase.auth.signInWithPassword=async()=>{
    applySession('SIGNED_IN',{user});
    return {data:{user}}
  }`)
await run('signIn(form)')
assert.doesNotMatch(root.innerHTML,/id="login"/)
assert.equal(message.textContent,'')
assert.match(root.innerHTML,/Student dashboard.*View results/)
assert.equal(run('admin'),false)

run("user.app_metadata.role='admin'")
await run('signIn(form)')
assert.doesNotMatch(root.innerHTML,/id="login"/)
assert.match(root.innerHTML,/Admin dashboard.*Manage events/)
assert.equal(run('admin'),true)
run("page='settings';user.app_metadata={};applySession('TOKEN_REFRESHED',{user})")
assert.equal(run('admin'),false)
assert.match(root.innerHTML,/Student dashboard/)
run("applySession('SIGNED_OUT',null)")
assert.match(root.innerHTML,/id="login"/)
assert.doesNotMatch(root.innerHTML,/Combined leaderboard/)

assert.equal(run('state.events.length'),0)
run("admin=true;state.events=[{id:'2',gender:'Men',type:'Individual'}]")
assert.doesNotMatch(run("modal('result','2')"),/name="players" required/)
for(const players of ['', 'A | AIML | Men']){
  handlers.submit({preventDefault(){},target:{id:'resultForm',dataset:{eventId:'2'},p1:'AIML',p2:'ECE',players}})
  assert.equal(run('calls.at(-1).places.join()'),'AIML,ECE')
  assert.equal(run('calls.at(-1).roster.length'),players?1:0)
}

run(`state.events=[{id:'track',sport:'Athletics - Long jump'},{id:'field',sport:'Athletics'},{id:'team',sport:'Cricket'}]
state.results=state.events.map(e=>({eventId:e.id,places:['ECE','CSE','MBA','AIDS']}))
state.settings.athleticsPoints={1:12,2:8,3:4,4:0}`)
assert.equal(run("totals().map(x=>x.points).join()"),'54,36,23,10,0,0')
assert.match(run("modal('result','track')"),/12 pts/)
assert.match(run("modal('result','team')"),/30 pts/)
run('state.settings.athleticsPoints[1]=15')
assert.equal(run('totals()[0].points'),60)
