import {terms,groups,day,validate,merge,stats,grade,initial,parseBulk,upgrade,paperOrder,resumeIndex} from './model.mjs'
import {obstacles,reviewRowsFor,composeReview,polishRequest,parsePolish} from './draft.mjs'
import {currentVersion,register,checkUpdate} from './update.js'
const $=s=>document.querySelector(s)
const modal=$('dialog')
const key='zhiyu.study.v1'
const icons={
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 task:'M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4M9 3h6v4H9zM8 14l3 3 5-6',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 lab:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
 review:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v6l3 2',
 note:'M14 3H5q-2 0-2 2v14q0 2 2 2h14q2 0 2-2v-9M9 15l1-4L19 2l3 3-9 9Z',
 plus:'M5 12h14M12 5v14',down:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
 calendar:'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM7 3v4m10-4v4M3 10h18',
 find:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-9-5v5l3 2',
 data:'M4 5a8 3 0 1 0 16 0 8 3 0 1 0-16 0v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0',
 settings:'M10 3h4l.8 2.1 2 .9 2.3-.7 2 3.5-1.6 1.9v2.6l1.6 1.9-2 3.5-2.3-.7-2 .9L14 21h-4l-.8-2.1-2-.9-2.3.7-2-3.5 1.6-1.9v-2.6L2.9 8.8l2-3.5 2.3.7 2-.9ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 check:'M5 12l5 5 9-10',close:'M6 6l12 12M6 18 18 6',bars:'M5 20v-7m7 7V4m7 16V9',
 code:'M12 2 2 8v9l10 5 10-5V8ZM2 8l10 5 10-5M12 13v9M7 5l10 5',math:'M19 7V4H5l7 8-7 8h14v-3',
 art:'M12 3a9 9 0 1 0 0 18q2 0 1-3t3-3q5 0 5-4 0-8-9-8Zm-5 9h.2M10 8h.2m5 0h.2M17 11h.2',
 cap:'M2 9l10-5 10 5-10 5Z M6 12v5q6 5 12 0v-5M22 9v7',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',more:'M5 12h.1M12 12h.1M19 12h.1'
}
const I=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,cls='',label='')=>`<button type="button" class="${cls}" data-a="${a}" ${label?`title="${label}" aria-label="${label}"`:''}>${t}</button>`
const iconBtn=(a,i,label)=>btn(a,I(i,17),'icon',label)

const labels={home:'学习概览',book:'刷题练习',wrong:'错题本',review:'复盘总结',data:'题包与备份',settings:'个人设置',quiz:'正在练习',result:'本轮总结'}
icons.wrong='M5 3h14a1 1 0 0 1 1 1v17l-8-4-8 4V4q0-1 1-1M10 7l4 4m0-4-4 4'
icons.play='M6 4l13 8-13 8z'
const nav=['home','book','wrong','review']
const uid=()=>crypto.randomUUID()
const tag=(t,n=0)=>`<span class="tag c${n}">${esc(t)}</span>`
const opt=(v,t,sel)=>`<option value="${v}" ${String(v)===String(sel)?'selected':''}>${esc(t)}</option>`
const termOptions=term=>terms.map((t,i)=>opt(i,t,term)).join('')
const empty=t=>`<p class="empty">${t}</p>`
let db,storage,page='home',filter='',category=-1,status='待巩固',search='',timer,session,pending,answer='',saving=false
let courses,questions,reviews,map,history,wrongs,activeCourses
const get=id=>map.get(id)
const byDate=(a,b)=>b.updated-a.updated
const visible=c=>c&&(!c.term||!db.term||c.term===db.term)
const matches=q=>!filter||q.course===filter
const options=(selected,list=activeCourses)=>list.map(c=>opt(c.id,c.title,selected)).join('')
const attempt=q=>history.get(q.id)
const chosen=()=>get(filter)
function request(r){
 return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
}
async function boot(){
 try{
  const r=indexedDB.open('zhiyu-practice',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('state')
  storage=await request(r)
  const saved=await request(storage.transaction('state').objectStore('state').get('db'))
  db=saved?upgrade(validate(saved)):initial()
  session=db.session
  render()
 }catch(e){$('main').textContent='无法读取本地题库，请允许浏览器存储并刷新。'+e.message}
}
function toast(t){
 $('#toast').textContent=t;$('#toast').classList.add('on')
 clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('on'),3000)
}
async function save(changes=[],patch={}){
 if(saving)throw Error('数据正在保存，请稍后再试')
 saving=true
 try{
  const tx=storage.transaction('state','readwrite'),store=tx.objectStore('state')
  const latest=await request(store.get('db'))||db
  const merged=new Map(upgrade(latest).items.map(x=>[x.id,x]))
  for(const x of changes)merged.set(x.id,x)
  const next=validate({...latest,term:db.term,...patch,items:[...merged.values()],session})
  await new Promise((resolve,reject)=>{
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);store.put(next,'db')
  })
  db=next
 }catch(e){alert('保存失败，请检查剩余空间。'+e.message);throw e}
 finally{saving=false}
}
function derive(){
 const all=db.items.filter(x=>!x.deleted)
 map=new Map(all.map(x=>[x.id,x]))
 courses=all.filter(x=>x.type==='course')
 activeCourses=courses.filter(visible)
 questions=all.filter(x=>x.type==='question'&&visible(get(x.course)))
 history=stats(all)
 wrongs=questions.filter(q=>attempt(q)?.wrong).sort((a,b)=>attempt(b).lastWrong.updated-attempt(a).lastWrong.updated)
 reviews=all.filter(x=>x.type==='review'&&(!db.term||!x.term||x.term===db.term)).sort(byDate)
}
function render(){
 derive()
 const navBtn=n=>btn('go:'+n,I(n)+labels[n]+(n==='wrong'&&remaining().length?`<em>${remaining().length}</em>`:''),page===n?'active':'')
 $('aside').innerHTML=`<div class="brand"><img src="./icon.svg" alt="">知屿</div>
 <label class="term">${I('cap')}<select aria-label="切换学期" id="term">${termOptions(db.term)}</select>${I('down',15)}</label>
 <nav>${nav.map(navBtn).join('')}</nav>
 <div class="quick"><div class="row"><small>我的科目</small>${iconBtn('course','plus','新建科目')}</div>
 ${activeCourses.map((c,i)=>btn('subject:'+c.id,`<i class="dot c${i%4}"></i><span>${esc(c.title)}</span>`,filter===c.id&&page==='book'?'active':'')).join('')}</div>
 <footer>${navBtn('data')}${navBtn('settings')}</footer>`
 $('header').innerHTML=`<div class="title"><img src="./icon.svg" alt="">${labels[page]}</div><div class="actions">
 ${btn('search',I('find',17)+'<span>搜索题目、总结…</span><kbd>Ctrl K</kbd>','search','搜索题库和总结')}
 ${btn('go:settings',esc((db.name||'我').slice(0,1)),'avatar','个人设置')}</div>`
 $('#mobile').innerHTML=[...nav,'more'].map((n,i)=>btn(n==='more'?'menu':'go:'+n,I(n,21)+['首页','刷题','错题本','总结','更多'][i],page===n?'active':'')).join('')
 $('main').innerHTML=({home,book,wrong,review,data,settings,quiz,result})[page]()
}
function go(p,id=''){
 page=p;filter=id;search='';category=-1;status='待巩固'
 modal.close();render();window.scrollTo(0,0)
}
const remaining=()=>wrongs.filter(q=>!attempt(q).mastered)
const section=(name,link,label)=>`<div class="row sectionTitle"><h2>${name}</h2>${btn(link,label+I('right',14),'link')}</div>`
function home(){
 const date=new Date(),h=date.getHours()
 const today=db.items.filter(x=>x.type==='attempt'&&!x.deleted&&day(x.updated)===day()&&visible(get(get(x.q)?.course))).length
 const daily=questions[Math.floor(Date.now()/86400000)%questions.length]
 const resume=resumeIndex(session,db.items)>=0
 return `<section class="hero">
 <div class="date">${I('calendar',16)} ${date.getFullYear()}年${date.getMonth()+1}月${date.getDate()}日　星期${'日一二三四五六'[date.getDay()]}</div>
 <h1>${h<6?'夜深了':h<12?'早上好':h<14?'中午好':h<18?'下午好':'晚上好'}，${esc(db.name||'同学')}</h1>
 <p>今日已练 <strong>${today}</strong> 题　·　待巩固错题 <strong>${remaining().length}</strong> 道</p>
 <div class="actions">${btn(resume?'resume':'start',I('play',16)+(resume?'继续练习':'开始刷题'),'primary')}${btn('go:wrong',I('wrong',16)+'错题本','white')}</div></section>
 ${section('分科练习','go:book','全部题库')}
 ${cards(activeCourses.slice(0,3))}
 <div class="grid"><section class="panel daily"><div class="row"><h2><span class="accent"></span>每日一题</h2>${daily?tag(get(daily.course).title):''}</div>
 ${daily?`<p>${esc(daily.title)}</p>${btn('one:'+daily.id,'去答题 '+I('right',15),'primary')}`:empty('请先添加题目')}</section>
 <section class="panel"><div class="row"><h2><span class="accent"></span>最近复盘</h2>${btn('reflect',I('note',16)+'帮我写总结','link')}</div>
 ${reviews.length?reviewRows(reviews.slice(0,2)):`<div class="blank">${I('review',32)}<p>练习后，记下错因和解题方法</p></div>`}</section></div>`
}
function cards(list){
 return `<div class="cards">${list.map(c=>{
  const i=courses.indexOf(c)%4
  return btn('subject:'+c.id,`<div class="symbol">${I(c.group===2?'lab':['math','code','book','cap'][i],25)}</div><div class="grow"><h3>${esc(c.title)}</h3><small>${groups[c.group]} · ${questions.filter(q=>q.course===c.id).length} 道题</small></div>${I('right',17)}`,'panel card c'+i)
 }).join('')}${list.length?'':btn('course',I('plus')+'新建科目','panel card')}</div>`
}
const tabs=(list,sel,cmd)=>`<div class="tabs">${list.map((t,i)=>btn(cmd+':'+i,t,i===sel?'active':'')).join('')}</div>`
function book(){
 if(!chosen())return `<div class="row heading"><h2>我的题库</h2><div class="actions">${btn('import','导入题包','white')}${btn('course',I('plus',16)+'新建科目','primary')}</div></div>
 ${tabs(['全部',...groups],category+1,'group')}${cards(activeCourses.filter(c=>category<0||c.group===category))}
 <div class="panel prose"><h2>添加练习</h2><p>进入科目后可逐题录入或批量粘贴题目。课内作业和样卷题包可直接从本机导入。</p>
 <div class="actions">${btn('newq','录入题目','white')}${btn('bulk','批量粘贴','white')}${btn('start','随机练习','primary')}</div></div>`
 const c=chosen(),list=questions.filter(matches)
 const count=c.id==='math'?paperOrder(list).length:0
 return `<div class="row heading">${btn('go:book',I('left',16)+'全部科目','link')}${btn('course:'+c.id,'编辑科目','link')}</div>
 <section class="panel prose"><small>${groups[c.group]} · ${terms[c.term]} · ${list.length} 题</small><h2>${esc(c.title)}</h2>
 <div class="actions">${btn('start:'+c.id,I('play',16)+'开始练习','primary')}${count?btn('b1','B1 卷序练习 · '+count+' 题','white'):''}${btn('newq','录入题目','white')}${btn('bulk','批量粘贴','white')}</div></section>
 ${c.id==='math'?btn('textbook','按教材题号录入错题','white'):''}<section class="panel list">${qrows(list)}</section>`
}
function qrows(list,isWrong=false){
 return list.map(q=>{
  const s=attempt(q)
  return `<div class="entry">${btn('one:'+q.id,`<div class="grow"><h3>${esc(q.title)}</h3><small>${esc(get(q.course).title)} · ${q.kind}${s?.wrong?' · 错 '+s.wrong+' 次 · '+(s.mastered?'已掌握':'待巩固'):s?' · 已练习':''}</small></div>`,'grow left')}
  ${isWrong?btn('why:'+q.id,'错因','link'):iconBtn('edit:'+q.id,'note','编辑题目')}${btn('one:'+q.id,'练习','white')}</div>`
 }).join('')||empty('这里还没有题目')
}
const states=['待巩固','已掌握','全部']
function selectFilter(){
 return `<select id="filter" aria-label="筛选科目">${opt('','全部科目',filter)}${options(filter)}</select>`
}
function wrongList(){
 return wrongs.filter(q=>matches(q)&&(status==='全部'||attempt(q).mastered===(status==='已掌握')))
}
function wrong(){
 const list=wrongList()
 return `<div class="row heading">${selectFilter()}<div class="actions">${btn('record','录入错题','white')}${btn('retry','错题重练','primary')}</div></div>
 ${tabs(states,states.indexOf(status),'state')}
 <section class="panel list"><p class="hint">答错自动收录，连续答对两次归入「已掌握」。再次答错会回到「待巩固」。</p>${list.length?qrows(list,true):empty('当前分类没有错题')}</section>`
}
function reviewRows(list){
 return list.map(x=>btn('reflect:'+x.id,`<div class="grow"><h3>${esc(x.title)}</h3><small>${day(x.updated)} · ${esc(get(x.course)?.title||'综合复盘')}</small><p>${esc(x.body||x.gap)}</p></div>${I('right',16)}`,'entry')).join('')||empty('点「帮我写总结」，用答题记录起草第一篇复盘。')
}
function review(){
 return `<div class="row heading">${selectFilter()}${btn('reflect',I('note',16)+'帮我写总结','primary')}</div>
 <section class="panel list">${reviewRows(reviews.filter(matches))}</section>`
}
function data(){
 return `<section class="panel prose"><div class="row"><h2>知屿 ${currentVersion}</h2>${btn('update','检查更新','primary')}</div>
 <p id="updateStatus" role="status">${navigator.serviceWorker?.controller?'离线功能已就绪':'首次使用请联网完成加载。'}</p>
 <a href="./repair.html">更新遇到问题？打开修复工具</a></section>
 <section class="panel prose"><h2>导入题包与备份</h2>
 <p>选择知屿 JSON 文件即可合并题库和记录。相同编号以最近修改或删除为准。导入前建议先导出本机备份。</p>
 <div class="actions">${btn('import',I('plus',16)+'导入题包或备份','primary')}${btn('export',I('download',16)+'导出备份','white')}</div>
 <p>数据保存在本机浏览器。换设备或清理缓存前请导出备份，私下传给另一台设备后导入。文件可能包含原题和个人作答，请勿公开。</p></section>
 <section class="panel prose"><h2>安装到手机或电脑</h2><p>iPhone 请用 Safari 打开下方网址，点「分享 → 添加到主屏幕」。安卓或电脑请在浏览器菜单选择「安装应用」或「添加到主屏幕」。先完成安装，再在应用里导入题包。</p>
 <a href="https://jiejie588.github.io/study-island/">https://jiejie588.github.io/study-island/</a>
 </section>`
}
function settings(){
 return `<section class="panel prose"><h2>个人设置</h2><form id="profile">
 <label>称呼<input name="name" maxlength="24" placeholder="同学" value="${esc(db.name)}"></label>
 <label>当前学期<select name="term">${termOptions(db.term)}</select></label>
 <button class="primary">保存设置</button></form></section>
 <section class="panel prose"><h2>知屿 · 大学学习平台</h2><p>版本 ${currentVersion}　·　MIT 开源许可</p>
 <div class="actions">${btn('go:data','题包与备份','white')}<a href="https://github.com/jiejie588/study-island" target="_blank" rel="noopener">GitHub 项目 ↗</a></div></section>`
}

function popup(title,html){
 modal.innerHTML=`<div class="row"><h2 id="dialogTitle">${title}</h2>${iconBtn('close','close','关闭')}</div>${html}`
 modal.showModal();modal.scrollTop=0
}
function figure(q){
 if(q.image)return photo(q.image)
 if(!/^drawing-[0-4]$/.test(q.id))return ''
 const step=['drawing-3','drawing-4'].includes(q.id)
 return `<svg viewBox="0 0 320 200" class="diagram" aria-label="立体示意图">
 <g stroke="#28594f" stroke-linejoin="round" stroke-width="1.6">
 <path fill="#a5d7ca" d="M224 156l50-32V${step?80:28}l-50 32Z"/>
 <path fill="#e5f5ed" d="M64 60l50-32h${step?80:160}l-50 32Z"/>
 ${step?'<path fill="#a5d7ca" d="M144 60l50-32v52l-50 32Z"/><path fill="#e5f5ed" d="M144 112l50-32h80l-50 32Z"/>':''}
 <path fill="#c9eade" d="M64 156V60h${step?'80v52h80':'160'}V156Z"/></g>
 <g font-size="13" fill="#174c40" text-anchor="middle">${step?'':'<text x="144" y="175">40</text><text x="45" y="112">30</text><text x="260" y="156">20</text>'}<text x="134" y="137">正前方</text></g></svg>`
}
const photo=src=>`<button type="button" data-a="zoom" class="photo" aria-label="放大题图"><img src="${src}" alt="制图练习图，点击放大"></button>`
const current=()=>get(session.ids[session.index])
const answers=()=>db.items.filter(x=>x.type==='attempt'&&x.session===session.id&&!x.deleted)
const letter=i=>String.fromCharCode(65+i)
function quiz(){
 const q=current()
 if(!q)return empty('此题已删除，请从题库重新开始。')
 const record=answers().find(t=>t.q===q.id)
 const shown=!!record||pending
 const finished=record&&resumeIndex(session,db.items)<0
 const val=record?.answer??answer
 return `<div class="row heading">${btn('go:home',I('left',15)+(finished?'返回首页':'稍后继续'),'link')}<small>第 ${session.index+1} / ${session.ids.length} 题</small></div>
 <section class="panel practice"><div class="actions">${tag(q.kind)}${tag(get(q.course).title,1)}</div>
 <h2>${esc(q.title)}</h2>${figure(q)}
 <form id="solve">
 ${q.kind==='单选'?q.choices.map((s,i)=>`<label class="choice ${shown&&q.answer===letter(i)?'correct':shown&&val===letter(i)?'incorrect':''}"><input type="radio" name="answer" value="${letter(i)}" ${letter(i)===val?'checked':''} ${shown?'disabled':''} required><b>${letter(i)}</b>${s===letter(i)?'':esc(s)}</label>`).join(''):
 `<textarea name="answer" maxlength="60000" ${shown?'readonly':q.kind==='填空'?'required':''} placeholder="${q.kind==='填空'?'输入答案':'写下思路，也可以在纸上完成后查看参考'}">${esc(val)}</textarea>`}
 ${shown?'':`<button class="primary">${q.kind==='简答'?'查看参考并自评':'提交答案'}</button>`}</form>
 ${shown?`<div class="feedback ${record&&!record.ok?'miss':''}"><h3>${record?(record.ok?'回答正确':'已加入错题本'):'请对照参考自评'}</h3><p><b>参考答案　</b>${esc(q.kind==='单选'?q.answer+(q.choices[q.answer.charCodeAt(0)-65]===q.answer?'':' · '+q.choices[q.answer.charCodeAt(0)-65]):q.kind==='填空'?q.answer.replaceAll('|',' / '):q.answer)}</p>
 ${q.solution?photo(q.solution):''}<p><b>解析　</b>${esc(q.explain)}</p></div>
 <div class="actions">${record?btn('why:'+q.id,'起草复盘','white')+btn('next',finished?'查看本轮总结':'下一题','primary'):
 btn('grade:no','还需练习','white')+btn('grade:yes','已答对','primary')}</div>`:''}</section>`
}
function result(){
 const list=answers(),missed=list.filter(x=>!x.ok)
 return `<section class="panel prose"><h2>本轮完成 ${list.length} 题，答对 ${list.length-missed.length} 题</h2><p>${missed.length?'答错的题已自动加入错题本。':'这轮全对，可以直接起草本轮总结。'}</p>
 <div class="actions">${missed.length?btn('redo','重练本轮错题','primary'):''}${btn('round','起草本轮总结','white')}${btn('go:book','返回题库','white')}</div></section>
 <section class="panel list"><h2>本轮回顾</h2>${list.map(x=>`<div class="entry">${tag(x.ok?'正确':'错误',x.ok?0:2)}${btn('why:'+x.q,esc(get(x.q)?.title||'已删除'),'grow left')}${btn('one:'+x.q,'重练','link')}</div>`).join('')}</section>`
}
async function begin(list){
 if(!list.length){toast('没有可练习的题目');return}
 if(resumeIndex(session,db.items)>=0&&!confirm('开始新一轮？已提交的答案会保留，当前轮次将结束。'))return
 session={ids:list.map(q=>q.id),id:uid(),index:0}
 pending=false;answer=''
 await save();go('quiz')
}
function setup(list){
 if(!list.length){toast('暂无可练习题目');return}
 const n=list.length
 popup('开始练习',`<form id="setup"><label>科目<select name="course" id="pick">${opt('','全部科目',filter)}${options(filter)}</select></label>
 <label>题量<select name="count">${[5,10,20].map(i=>opt(i,i+' 题',10)).join('')}${opt(0,'全部题目',-1)}</select></label>
 <label>顺序<select name="mode"><option>随机练习</option><option>顺序练习</option><option>仅练未做题</option></select></label><small>题量不足时按实际题数开始</small>
 <button class="primary">开始答题</button></form>`)
}
async function recordAnswer(ok){
 const q=current()
 if(answers().some(t=>t.q===q.id))return
 await save([{type:'attempt',id:uid(),q:q.id,session:session.id,ok,answer,updated:Date.now()}])
 pending=false;render()
 $('.feedback')?.scrollIntoView({block:'nearest'})
}
function field(k,t,val='',area=false,required=false,hint='',len=60000){
 const attrs=`name="${k}" maxlength="${len}" ${required?'required':''} placeholder="${esc(hint)}"`
 return `<label>${t}${area?`<textarea ${attrs}>${esc(val)}</textarea>`:`<input ${attrs} value="${esc(val)}">`}</label>`
}
const foot=(x,canRemove=true)=>`<div class="formfoot">${x.id&&canRemove?btn('delete:'+x.id,'删除','danger'):''}${btn('close','取消','white')}<button class="primary">保存</button></div>`
const chooseCourse=(id,optional=false)=>`<label>科目<select name="course" required>${optional?opt('all','综合复盘',id||'all'):''}${options(id||filter)}</select></label>`
function courseForm(x={}){
 popup(x.id?'编辑科目':'新建科目',`<form id="course" data-id="${x.id||''}">
 ${field('title','科目名称',x.title,false,true,'例如 高等数学 · 极限',100)}
 <label>类别<select name="group">${groups.map((t,i)=>opt(i,t,x.group??Math.max(0,category))).join('')}</select></label>
 <label>所属学期<select name="term">${termOptions(x.term??db.term)}</select></label>${foot(x)}</form>`)
}
function questionForm(x={},wrong=false){
 popup(x.id?'编辑题目':wrong?'直接录入错题':'录入题目',`<form id="question" data-id="${x.id||''}" data-record="${wrong}">
 ${chooseCourse(x.course)}
 <label>题型<select id="kind" name="kind">${['单选','填空','简答'].map(t=>opt(t,t,x.kind||(wrong?'简答':'单选'))).join('')}</select></label>
 ${field('title','题目',x.title,true,true)}<div id="choices">${field('choices','选项（每行一个，2 至 8 行）',x.choices?.join('\n'),true)}</div>
 ${field('answer','正确答案或自评要点',x.answer,true,true,'单选填字母，填空可用 | 分隔多个等价答案')}
 ${field('explain','解析与易错点',x.explain,true)}${foot(x)}</form>`)
 $('#choices').hidden=$('#kind').value!=='单选'
}
function reflect(x={},q,round=false){
 const related=q||get(x.q)
 const last=related&&attempt(related)?.lastWrong
 const initialTitle=x.title||(related?'单题复盘 · '+related.title.slice(0,50):day()+(round?' 本轮练习':' 学习复盘'))
 const fixed=!!related||round
 popup('复盘总结',`<form id="reflection" data-id="${x.id||''}" data-q="${related?.id||''}">
 ${related?`<details><summary>查看原题与解析</summary><p>${esc(related.title)}</p>${figure(related)}
 <p>${last?'最近错答：'+esc(last.answer||'纸上作答')+'<br>':''}参考：${esc(related.answer)}</p>${related.solution?photo(related.solution):''}<p>${esc(related.explain)}</p></details>`:''}
 <div class="fields">${chooseCourse(related?.course||x.course||filter,true)}
 ${fixed?'':`<label>练习范围<select id="period"><option value="1">今天</option><option value="7">近 7 天</option><option value="30">近 30 天</option><option value="0">全部记录</option></select></label>`}</div>
 <div class="draftbox">
 <div class="row"><b>${related?'这道题':round?'本轮练习':'学习复盘'}</b>${btn('compose','帮我写','primary')}</div>
 <div class="reasons">${obstacles.map(([text],i)=>`<button type="button" data-a="reason:${i}" aria-pressed="false">${text}</button>`).join('')}</div>
 <small role="status" id="draftStatus"></small>
 </div>
 ${field('title','标题',initialTitle,false,true,'',150)}
 ${field('body','方法与收获',x.body||'',true,false,'也可以只写几个关键词')}
 ${field('gap','卡在哪里（选填）',x.gap||'',true,false,'说不清也可以留空')}
 ${field('next','下次怎么做',x.next||'',true,false,'写一件能做到的小事')}
 <div class="share-review">
 <div class="actions">${btn('copyreview','复制给 ChatGPT','white')}${btn('pastebox','填入润色稿','link')}</div>
 <small role="status" id="copyStatus">只复制上面四栏和润色要求。请自行粘贴到对话中，不会自动发送。</small>
 <textarea id="copyFallback" aria-label="手动复制" hidden readonly></textarea>
 <div id="pastebox" hidden><label>粘贴 ChatGPT 回复<textarea id="polished" maxlength="60000" placeholder="【方法与收获】…&#10;【卡在哪里】…&#10;【下次怎么做】…"></textarea></label>
 ${btn('applypolish','应用润色稿','white')} <small role="status" id="pasteStatus"></small></div>
 </div>
 ${foot(x)}</form>`)
 const form=$('#reflection'),fields=form.elements
 const status=$('#draftStatus')
 const values=()=>['title','body','gap','next'].map(k=>fields[k].value).join('\n')
 let previous=x.id?null:values()
 let reason=-1
 function write(index=reason){
  if(values()!==previous&&!confirm('重新起草会替换当前四栏的文字，保存后才会更新原记录。继续吗？'))return false
  const course=fields.course.value==='all'?'':fields.course.value
  const days=Number($('#period')?.value||0)
  const scope=related?'这道题':round?'本轮':days===1?'今天':days?'近 '+days+' 天':'这段时间'
  const rows=reviewRowsFor(db.items,related?[related]:round?db.items.filter(t=>t.type==='question'):questions,{
   course:related?'':course,question:related?.id,round:round?session.id:'',days
  })
  const draft=composeReview(rows,scope,index)
  reason=index
  form.querySelectorAll('.reasons button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===reason)))
  const subject=get(course)?.title
  fields.title.value=(draft?.topic?day()+' · '+(subject?subject+' · ':'')+draft.topic:initialTitle).slice(0,150)
  for(const k of ['body','gap','next'])fields[k].value=draft?.[k]||''
  status.textContent=rows.length?'根据本机 '+rows.length+' 次作答起草。可点选一个困难，再确认保存。':draft?'已根据你选择的困难起草，确认后可保存。':'这段时间没有作答。选一个困难就能起草，也可以换个范围。'
  previous=values()
  return true
 }
 form.querySelector('[data-a=compose]').onclick=()=>write()
 form.querySelectorAll('.reasons button').forEach((b,i)=>b.onclick=()=>write(i===reason?-1:i))
 for(const input of [fields.course,$('#period')]){
  if(!input)continue
  let old=input.value
  input.onchange=()=>{
   if(!x.id&&!related&&!write())input.value=old
   else old=input.value
  }
 }
 if(!x.id)write()
 else status.textContent='这是你保存的总结。只有确认后才会重新起草。'
}
async function copyReview(){
 const f=$('#reflection').elements,status=$('#copyStatus'),fallback=$('#copyFallback')
 const values=Object.fromEntries(['title','body','gap','next'].map(k=>[k,f[k].value.trim()]))
 if(!['body','gap','next'].some(k=>f[k].value.trim())){
  status.textContent='先选一个困难或填几个关键词。';return
 }
 const text=polishRequest(values)
 try{
  await navigator.clipboard.writeText(text)
  fallback.hidden=true
  status.textContent='已复制，请粘贴到 ChatGPT 对话里。收到回复后点「填入润色稿」。'
 }catch{
  fallback.value=text;fallback.hidden=false;fallback.focus();fallback.select()
  status.textContent='浏览器未允许自动复制，请长按下面的文字复制。'
 }
}
function pastePolish(){
 const text=$('#polished').value.trim()
 const parts=parsePolish(text)
 if(!text){$('#pasteStatus').textContent='请先粘贴润色稿。';return}
 if(!parts){
  $('#pasteStatus').textContent='没有识别出三个标签，请保留【方法与收获】【卡在哪里】【下次怎么做】。原稿未变。'
  return
 }
 const form=$('#reflection')
 for(const [k,value] of Object.entries(parts))form.elements[k].value=value
 $('#pastebox').hidden=true
 $('#copyStatus').textContent='润色稿已填入，检查后点保存。'
 form.elements.body.scrollIntoView({block:'center'})
}
function download(){
 const a=document.createElement('a')
 const {session:ignored,...content}=db
 a.href=URL.createObjectURL(new Blob([JSON.stringify(content)],{type:'application/json'}))
 a.download='zhiyu-'+day()+'.backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function results(q){
 const has=x=>[x.title,x.body,x.gap,x.next,get(x.course)?.title].join(' ').toLowerCase().includes(q.trim().toLowerCase())
 $('#results').innerHTML=qrows(questions.filter(has))+reviewRows(reviews.filter(has))
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(saving)return
 const form=e.target,{id}=form.dataset,x=get(id),f=Object.fromEntries(new FormData(form))
 for(const k in f)f[k]=f[k].trim()
 const now=Date.now()
 const base={id:id||uid(),updated:now}
 if('title'in f&&!f.title){toast('请填写名称或题目');return}
 let entries=[],patch={}
 switch(form.id){
  case 'setup':{
   let list=questions.filter(q=>!f.course||q.course===f.course)
   if(f.mode==='仅练未做题')list=list.filter(q=>!attempt(q))
   if(f.mode==='随机练习')for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]
   }
   if(!list.length){alert('当前没有符合条件的题目');return}
   modal.close();await begin(list.slice(0,+f.count||list.length));return
  }
  case 'solve':{
   answer=f.answer||''
   const q=current()
   if(!answer&&q.kind!=='简答'){toast('请先作答');return}
   const ok=grade(q,answer)
   if(ok===null){pending=true;render();$('.feedback').scrollIntoView({block:'nearest'})}
   else await recordAnswer(ok)
   return
  }
  case 'profile':patch={term:+f.term,name:f.name};break
  case 'course':entries=[{...base,type:'course',group:+f.group,term:+f.term,title:f.title}];break
  case 'question':{
   if(!f.answer){alert('请填写答案');return}
   const q={...x,...f,...base,type:'question',choices:[]}
   if(q.kind==='单选'){
    q.choices=f.choices.split('\n').map(t=>t.trim()).filter(Boolean)
    q.answer=f.answer.toUpperCase()
    if(q.choices.length<2||q.choices.length>8||!/^[A-H]$/.test(q.answer)||q.answer.charCodeAt(0)-65>=q.choices.length){alert('每行一个选项，答案请填对应字母 A 至 H');return}
   }
   entries=[q]
   if(form.dataset.record==='true')entries.push({id:uid(),type:'attempt',session:uid(),q:q.id,ok:false,answer:'',updated:now})
   break
  }
  case 'bulk':
   try{entries=parseBulk(f.text,f.course)}catch(err){alert(err.message);return}break
  case 'reflection':{
   if(!f.body&&!f.gap&&!f.next){alert('请至少填写一项总结');return}
   entries=[{...base,...f,course:f.course==='all'?'':f.course,q:form.dataset.q||'',type:'review',term:db.term}];break
  }
 }
 await save(entries,patch)
 modal.close();derive()
 if(form.id==='course'){go('book',visible(get(base.id))?base.id:'')}
 else if(form.id==='profile')go('home')
 else render()
 toast('已保存')
})
document.addEventListener('change',async e=>{
 const t=e.target
 if(t.id==='kind')$('#choices').hidden=t.value!=='单选'
 if(t.id==='filter'){filter=t.value;render()}
 if(t.id==='term'){await save([],{term:+t.value});go('home')}
 if(t.id==='file'&&t.files.length){
  try{
   const other=validate(JSON.parse(await t.files[0].text()))
   const count=other.items.filter(x=>x.type==='question'&&!x.deleted).length
   if(confirm('文件包含 '+count+' 道题。合并到本机？同编号以最近修改或删除为准。')){
    const merged=merge(db,other)
    await save(merged.items,{name:merged.name,term:0})
    go('book');toast('已合并题包与记录')
   }
  }catch(err){alert('未能导入，请检查知屿 JSON 文件。'+err.message)}
  t.value=''
 }
})
document.addEventListener('input',e=>{
 if(e.target.id==='query')results(e.target.value)
})
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();$('button[data-a=search]').click()}
})
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-a]')?.dataset.a
 if(!a||saving)return
 const [cmd,v]=a.split(':'),x=get(v)
 switch(cmd){
  case 'go':go(v);break
  case 'subject':go('book',v);break
  case 'group':category=+v-1;render();break
  case 'state':status=states[v];render();break
  case 'course':courseForm(x);break
  case 'newq':case 'edit':case 'record':questionForm(x,cmd==='record');break
  case 'textbook':
   questionForm({course:'math',kind:'简答'},true)
   $('#question [name=title]').placeholder='例如 同济高数 1.1 第 3 题，另起一行填写题目'
   break
  case 'bulk':popup('批量粘贴',`<form id="bulk">${chooseCourse(filter)}<p class="hint">每题按题目、答案、解析、各个选项依次换行。题间留空行。填空题省略选项，单选题答案写大写字母。</p>${field('text','题目内容','',true,true,'2 的平方是多少？\n4\n2×2=4\n\n下列哪个数是偶数？\nB\n能被 2 整除\n1\n2')}${foot({})}</form>`);break
  case 'reflect':reflect(x);break
  case 'copyreview':await copyReview();break
  case 'pastebox':{
   const box=$('#pastebox')
   box.hidden=!box.hidden
   if(!box.hidden){$('#polished').focus();box.scrollIntoView({block:'nearest'})}
   break
  }
  case 'applypolish':pastePolish();break
  case 'round':reflect({},null,true);break
  case 'why':reflect(reviews.find(t=>t.q===v)||{},x);break
  case 'b1':await begin(paperOrder(questions));break
  case 'start':setup(questions.filter(matches));break
  case 'one':await begin([x]);break
  case 'resume':{
   const index=resumeIndex(session,db.items)
   if(index<0){go('home');break}
   if(index!==session.index){pending=false;answer=''}
   session.index=index
   go('quiz');break
  }
  case 'retry':await begin(wrongList());break
  case 'redo':await begin(answers().filter(t=>!t.ok).map(t=>get(t.q)).filter(Boolean));break
  case 'grade':await recordAnswer(v==='yes');break
  case 'next':{
   const index=resumeIndex(session,db.items)
   session.index=index<0?session.ids.length:index
   pending=false;answer=''
   await save();go(index<0?'result':'quiz');break
  }
  case 'delete':{
   if(x.type==='course'&&db.items.some(t=>!t.deleted&&t.course===v)){alert('请先移动或删除此科目的题目和总结。');return}
   if(!confirm('确认删除？删除后合并备份也会同步此删除。'))return
   if(session?.ids.includes(v))session=null
   await save([{id:v,deleted:true,updated:Date.now()}])
   modal.close();if(x.type==='course')go('book');else render()
   break
  }
  case 'close':modal.close();break
  case 'menu':popup('更多',`<nav>${['data','settings'].map(n=>btn('go:'+n,I(n)+labels[n])).join('')}${btn('import',I('plus')+'导入题包')}</nav>`);break
  case 'search':popup('搜索当前学期','<input id="query" placeholder="输入题目、科目或总结关键词"><div id="results"></div>');$('#query').focus();results('');break
  case 'export':download();break
  case 'import':modal.close();$('#file').click();break
  case 'zoom':{
   const d=document.createElement('dialog');d.className='zoom'
   d.innerHTML='<button>关闭大图</button>'
   d.append(e.target.closest('button').querySelector('img').cloneNode())
   document.body.append(d);d.showModal();d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();break
  }
  case 'update':await checkUpdate(e.target.closest('button'),$('#updateStatus'));break
 }
})
// A mobile OS can restore the existing app window without another boot.
function leaveCompletedQuiz(){
 if(page==='quiz'&&!saving&&!document.querySelector('dialog[open]')&&resumeIndex(session,db.items)<0)go('home')
}
window.addEventListener('pageshow',e=>{if(e.persisted)leaveCompletedQuiz()})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&(matchMedia('(display-mode: standalone)').matches||navigator.standalone))leaveCompletedQuiz()
})
boot()
if('serviceWorker'in navigator){
 const controlled=!!navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(!controlled)return
  const status=$('#updateStatus')
  if(status)status.textContent='新版已就绪，重新打开应用即可启用。'
  else toast('新版已就绪，重新打开应用即可启用')
 })
 register().catch(()=>toast('离线更新暂不可用，请稍后重试'))
}

