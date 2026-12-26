import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,validate,merge,stats,grade,parseBulk,upgrade,paperOrder,resumeIndex} from './model.mjs'
test('题目完整，答案与题型对应',()=>{
 const qs=validate(initial()).items.filter(x=>x.type==='question')
 assert.equal(qs.length,65)
 for(const q of qs){
  assert.ok(q.explain&&q.answer)
  assert.equal(grade(q,q.answer.split('|')[0]),q.kind==='简答'?null:true)
 }
 assert.ok(grade(qs[0],'３'))
})
test('连续两次正确后掌握，再错重置',()=>{
 const seq=[false,true,false,true,true,false].map((ok,i)=>({type:'attempt',updated:i,q:'a',ok}))
 for(const [i,expect] of [false,false,false,false,true,false].entries())
  assert.equal(stats(seq.slice(0,i+1)).get('a').mastered,expect)
})
test('重复导入不产生副本，保留最近的删除操作',()=>{
 const db=initial(),other=initial()
 other.items[1]={id:other.items[1].id,deleted:true,updated:10}
 const out=merge(merge(db,other),db)
 assert.equal(out.items.length,db.items.length)
 assert.ok(out.items[1].deleted)
})
test('批量导入及异常输入',()=>{
 assert.equal(parseBulk('问题\nA\n解析\n一\n二\n\n问题2\n数字','math').length,2)
 assert.throws(()=>parseBulk('问题\nZ\n解析\n一\n二','math'))
 const db=initial()
 db.items[1].image='https://example.org/image.png'
 assert.throws(()=>validate(db))
})
test('旧题库升级不覆盖个人内容，第二次加载不重复添加',()=>{
 const old=initial()
 old.items=old.items.filter(t=>!t.id.startsWith('lut-b1-'))
 old.items.push({id:'private',type:'course',term:0,title:'自建',group:1,updated:23})
 old.session={id:'unfinished',ids:['math-1'],index:0}
 const db=upgrade(validate(old))
 assert.deepEqual(db.session,old.session)
 assert.deepEqual(db.items.slice(0,old.items.length),old.items)
 const all=paperOrder(db.items)
 assert.equal(all.length,21)
 assert.equal(all.slice(0,5).map(q=>q.answer).join(''),'CCDDA')
 assert.equal(grade(all[5],'e^2'),true)
 assert.equal(grade(all[6],''),null)
 db.items[db.items.indexOf(all[0])]={id:all[0].id,deleted:true,updated:1}
 all[1].title='本地修改'
 const again=upgrade(validate(db))
 assert.equal(paperOrder(again.items).length,20)
 assert.equal(paperOrder(again.items)[0].title,'本地修改')
 assert.equal(again.items.length,db.items.length)
})
test('答完最后一题即完成，旧版停留在反馈页的单题也不再续做',()=>{
 const {items}=initial()
 const session={id:'one',index:0,ids:['politics-0']}
 assert.equal(resumeIndex(undefined,items),-1)
 assert.equal(resumeIndex(session,items),0)
 const record={type:'attempt',session:'one',q:'politics-0',ok:true,answer:'实践'}
 assert.equal(resumeIndex(session,[...items,record]),-1)
 assert.equal(resumeIndex(session,[...items,{...record,ok:false}]),-1)
})
test('续练只看本轮作答，跳过已删除的题和已提交的题',()=>{
 const {items}=initial()
 const session={id:'this',index:0,ids:['math-0','removed','math-2']}
 items.push({type:'attempt',session:'previous',q:'math-0',ok:true})
 assert.equal(resumeIndex(session,items),0)
 items.push({type:'attempt',session:'this',q:'math-0',ok:false})
 assert.equal(resumeIndex(session,items),2)
 items.push({type:'attempt',session:'this',q:'math-2',ok:true})
 assert.equal(resumeIndex(session,items),-1)
})
