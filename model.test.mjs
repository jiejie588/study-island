import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,validate,merge,stats,grade,parseBulk} from './model.mjs'
test('题目完整，答案与题型对应',()=>{
 const qs=validate(initial()).items.filter(x=>x.type==='question')
 assert.equal(qs.length,44)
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
