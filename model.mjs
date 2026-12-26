
import {bank} from './bank.mjs'
import {paper} from './b1.mjs'
export const terms=['全部学期',...['大一','大二','大三','大四'].flatMap(y=>[y+' · 上学期',y+' · 下学期'])]
export const groups=['通识课','专业课','科研探索']
export function day(stamp=Date.now()){
 const d=new Date(stamp)
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('-')
}
export function initial(){
 return {version:1,name:'',term:0,items:[...bank(),...paper]}
}
// Keep local edits and deletion markers when a new release adds exercises.
export function upgrade(db){
 const ids=new Set(db.items.map(x=>x.id))
 const additions=paper.filter(q=>!ids.has(q.id))
 return additions.length?{...db,items:[...db.items,...additions]}:db
}
export function paperOrder(questions){
 const byId=new Map(questions.filter(q=>q.course==='math').map(q=>[q.id,q]))
 return paper.map(q=>byId.get(q.id)).filter(Boolean)
}
// The displayed question can still be showing feedback after the last answer.
export function resumeIndex(session,items){
 if(!Array.isArray(session?.ids)||!session.id||session.index>=session.ids.length)return -1
 const available=new Set(),answered=new Set()
 for(const item of items){
  if(item.deleted)continue
  if(item.type==='question')available.add(item.id)
  if(item.type==='attempt'&&item.session===session.id)answered.add(item.q)
 }
 return session.ids.findIndex(id=>available.has(id)&&!answered.has(id))
}
export function stats(items){
 const result=new Map()
 for(const x of items.filter(x=>x.type==='attempt'&&!x.deleted).sort((a,b)=>a.updated-b.updated)){
  const s=result.get(x.q)||{wrong:0,streak:0,total:0}
  s.total++
  if(!x.ok){s.wrong++;s.streak=0;s.lastWrong=x}
  else s.streak++
  s.last=x
  s.mastered=s.streak>=2
  result.set(x.q,s)
 }
 return result
}
export function grade(q,answer){
 if(q.kind==='简答')return null
 if(q.kind==='单选')return q.answer===answer
 const clean=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ')
 return q.answer.split('|').some(s=>clean(s)===clean(answer))
}
export function validate(db){
 function require(ok){if(!ok)throw Error('无法识别这份备份，请检查内容和版本。')}
 const str=(v,n=60000)=>typeof v==='string'&&v.length<=n
 const term=n=>Number.isInteger(n)&&n>=0&&n<=8
 const id=v=>str(v,80)&&/^[a-z0-9-]+$/i.test(v)
 require(db?.version===1&&Array.isArray(db.items)&&term(db.term)&&str(db.name,24))
 const ids=new Set()
 for(const x of db.items){
  require(x&&id(x.id)&&!ids.has(x.id)&&Number.isSafeInteger(x.updated)&&x.updated>=0&&x.updated<8640000000000000)
  ids.add(x.id)
  if(x.deleted)continue
  switch(x.type){
   case 'course':require(str(x.title,100)&&[0,1,2].includes(x.group)&&term(x.term));break
   case 'question':
    require(id(x.course)&&str(x.title)&&str(x.answer)&&str(x.explain)&&['单选','填空','简答'].includes(x.kind))
    for(const field of ['image','solution'])if(x[field]!=null)require(str(x[field],4000000)&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x[field]))
    if(x.kind==='单选')require(Array.isArray(x.choices)&&x.choices.length>=2&&x.choices.length<=8&&x.choices.every(t=>str(t))&&/^[A-H]$/.test(x.answer)&&x.answer.charCodeAt(0)-65<x.choices.length)
    break
   case 'attempt':require(id(x.q)&&id(x.session)&&typeof x.ok==='boolean'&&str(x.answer));break
   case 'review':require(str(x.title,150)&&str(x.body)&&str(x.gap)&&str(x.next)&&term(x.term)&&(!x.q||id(x.q))&&(!x.course||id(x.course)));break
   default:require(false)
  }
 }
 return db
}
export function merge(db,other){
 validate(other)
 const byId=new Map(db.items.map(x=>[x.id,x]))
 for(const x of other.items)if(!byId.has(x.id)||x.updated>byId.get(x.id).updated)byId.set(x.id,x)
 return validate({...db,name:db.name||other.name,items:[...byId.values()]})
}
export function parseBulk(text,course){
 const entries=text.trim().split(/\n\s*\n/)
 return entries.map((block,i)=>{
  const [title,answer,explain='',...choices]=block.split(/\r?\n/).map(t=>t.trim())
  const kind=choices.length?'单选':'填空'
  const x={id:crypto.randomUUID(),type:'question',title,kind,choices,answer,explain,course,updated:Date.now()}
  try{
   if(!title||!answer)throw Error()
   validate({items:[x],version:1,term:0,name:''})
  }catch{throw Error('第 '+(i+1)+' 题格式有误，请检查题目、答案和选项。')}
  return x
 })
}

