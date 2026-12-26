import test from 'node:test'
import assert from 'node:assert/strict'
import {composeReview,reviewRowsFor,polishRequest,parsePolish} from './draft.mjs'
import {initial} from './model.mjs'
const questions=initial().items.filter(x=>x.type==='question')
const now=new Date(2026,11,26,10).getTime()
const answer=(q,ok,hours=0,session='one')=>({type:'attempt',q,ok,session,answer:ok?'实践':'1',updated:now-hours*3600000})
const rows=(items,opts)=>reviewRowsFor(items,questions,{now,...opts})
test('正确题目不推断错因，已改对的题保留改正记录',()=>{
 const a=answer('politics-0',true)
 const draft=composeReview(rows([a]),'本轮')
 assert.equal(draft.gap,'')
 assert.match(draft.body,/实践/)
 const b=answer('politics-0',false,1)
 const repeat=composeReview(rows([a,b]),'今天')
 assert.match(repeat.body,/1 道题，提交 2 次，答对 1 次/)
 assert.match(repeat.body,/最近一次已经答对/)
 assert.equal(repeat.gap,'')
})
test('范围与科目按本地日期、学期、单题及轮次筛选',()=>{
 const data=[answer('math-0',false),answer('politics-0',true,12,'two'),answer('math-3',false,190),answer('private',true),{...answer('math-3',true),deleted:true}]
 assert.equal(rows(data).length,1)
 assert.equal(rows(data,{days:7}).length,2)
 assert.equal(rows(data,{days:7,course:'politics'}).length,1)
 assert.equal(rows(data,{round:'two'}).length,1)
 assert.equal(rows(data,{question:'math-3'}).length,1)
 assert.equal(rows(data,{days:0}).length,3)
 const missed=composeReview(rows(data),'今天')
 assert.match(missed.gap,/参考答案是“3”/)
 assert.doesNotMatch(missed.gap,/粗心|计算失误/)
})
test('没有作答时仅根据用户选择起草，未填写的内容不推测',()=>{
 assert.equal(composeReview([],'今天'),null)
 const d=composeReview([],'今天',0)
 assert.equal(d.body,'')
 assert.match(d.gap,/解释/)
})
test('复制仅包含选定的四栏，解析失败不生成新内容',()=>{
 const data={title:'复盘',body:'第一行\n第二行',gap:'',next:'继续',private:'不公开'}
 const req=polishRequest(data)
 assert.ok(!req.includes(data.private))
 assert.deepEqual(parsePolish(req.slice(req.indexOf('【方法与收获】',req.indexOf('标题')))),{body:data.body,gap:'',next:data.next})
 assert.equal(parsePolish('没有标签的回复'),null)
})
