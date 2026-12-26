import {day} from './model.mjs'

// The learner chooses a cause. A wrong answer by itself never proves one.
export const obstacles=[
 ['说不清思路','我知道一些要点，但还不能把它们连成一段完整的解释。','我会先说结论，再讲理由，最后举一个例子。'],
 ['看懂了不会做','对照解析时我能跟上，自己动手时却不知道从哪一步开始。','我会把解析盖住，先独立写出第一步。如果卡住，只看一步提示再接着做。'],
 ['概念混淆','我还没分清这道题涉及的概念和各自的适用条件。','我会把容易混淆的概念并排写下来，各找一个例子，再重做这道题。'],
 ['漏看条件','我在审题时漏掉了条件，影响了后面的判断。','我会先圈出已知条件和所求，再用自己的话复述题意。'],
 ['计算失误','我在计算中出了错，需要找出结果开始偏离的那一步。','我会把中间步骤分行写清楚，逐一检查符号和系数，再代回去验证。'],
 ['记不住','我还不能在没有提示时稳定地想起关键内容。','明天我会先凭记忆写下要点，再对照参考答案，只补遗漏的部分。']
]

const tips={
 'politics-0':['实践与真理','判断一种认识是否正确，要把它放到实践中，检验实际结果是否与预期相符。','我会选一次实验，分别说清原来的判断、实验结果，以及结果是否支持这个判断。'],
 'math-0':['基本极限','把 sin(3x)/x 改写为 3·sin(3x)/(3x)，才能直接用基本极限。','我会把 3 换成 5 重算一遍，检查配分母时外面的系数有没有写对。'],
 'math-1':['等价无穷小','用半角公式把 1 − cos x 化成 2sin²(x/2)，就能看出等价量是 x²/2。','我会试算 1 − cos(2x) 的等价量，注意括号里的系数也要平方。'],
 'lut-b1-1':['导数定义','分子里是 f(x₀ − h) − f(x₀)，对应的增量是 −h。分母却是 h，所以结果要带负号。','我会用 f(x) = x 代入原式，先算出 −1，再对照导数定义检查符号。'],
 'lut-b1-2':['无穷小比较','两个无穷小的比值趋于 1/2，所以它们同阶，但不等价。等价要求比值趋于 1。','我会把分母 x² 换成 x²/2，比较两次极限的区别。']
}
const short=(s,n)=>s.length<=n?s:s.slice(0,n-1)+'…'
const end=s=>/[。！？.!?]$/.test(s)?s:s+'。'
function takeaway(q){
 if(q.updated===0&&Object.hasOwn(tips,q.id))return tips[q.id]
 const topic=q.updated===0&&q.id.startsWith('lut-b1-')?q.explain.split('\n\n').at(-1).split(' · ')[0]:''
 const source=q.explain.split('\n\n')[0].trim()
 const content=source&&source.length<=210?source:''
 let next='我会先遮住答案重做一遍，再逐步对照解析，标出需要提示的地方。'
 if(q.course==='math')next='我会先写出要用的公式和适用条件，独立推一遍，再核对每一步。'
 if(q.course==='drawing'&&q.kind!=='简答')next='我会画一个简单的示意图，标出题目给出的条件，再核对自己的判断。'
 if(q.course==='drawing'&&q.kind==='简答')next='我会先在纸上独立画一遍，再对照参考图，逐处核对轮廓和投影关系。'
 if(q.course==='politics')next='我会合上答案，先用一句话解释这个概念，再举一个生活中的例子。'
 if(q.image&&!q.solution)next='我会在纸上重新作图，按题目中的自查要点逐项核对，再对照课堂讲评。'
 return [short(topic||q.title,36),content,next]
}
export function reviewRowsFor(items,questions,{course='',question='',round='',days=1,now=Date.now()}={}){
 const eligible=new Map(questions.filter(q=>!q.deleted&&(!course||course===q.course)&&(!question||question===q.id)).map(q=>[q.id,q]))
 const first=new Date(now)
 first.setDate(first.getDate()-days+1)
 const from=day(first),to=day(now)
 return items.filter(t=>!t.deleted&&t.type==='attempt'&&eligible.has(t.q)&&
  (round?t.session===round:question||days===0||(day(t.updated)>=from&&day(t.updated)<=to)))
  .sort((a,b)=>a.updated-b.updated).map(t=>({attempt:t,q:eligible.get(t.q)}))
}
export function composeReview(rows,scope,obstacle=-1){
 const chosen=obstacles[obstacle]
 if(!rows.length){
  if(!chosen)return null
  return {body:'',gap:chosen[1],next:chosen[2]}
 }
 const groups=new Map()
 for(const {q,attempt} of rows){
  const s=groups.get(q.id)||{q,misses:0,count:0}
  s.count++
  if(!attempt.ok)s.misses++
  s.last=attempt
  groups.set(q.id,s)
 }
 const ordered=[...groups.values()].sort((a,b)=>Number(a.last.ok)-Number(b.last.ok)||b.misses-a.misses||b.last.updated-a.last.updated)
 const focus=ordered[0],q=focus.q
 const [topic,idea,action]=takeaway(q)
 const correct=rows.filter(r=>r.attempt.ok).length
 const still=ordered.filter(s=>!s.last.ok)
 const recovered=ordered.filter(s=>s.last.ok&&s.misses)
 let body=rows.length===1?(correct?'这道题我答对了。':'这道题我还需要再练。'):
  `${scope}我练了 ${ordered.length} 道题，提交 ${rows.length} 次，答对 ${correct} 次。`
 if(recovered.length)body+=`其中 ${recovered.length} 道曾经做错的题，最近一次已经答对了。`
 if(idea)body+='\n'+end(idea)
 else body+='\n我会回到原题，弄清楚解题时该从哪里入手。'
 let gap=''
 if(still.length){
  if(ordered.length>1)gap=`有 ${still.length} 道题最近一次还没答对。`
  const last=focus.last
  if(q.kind!=='简答'&&last.answer){
   const choice=v=>q.kind==='单选'&&q.choices[v.charCodeAt(0)-65]?v+'（'+short(q.choices[v.charCodeAt(0)-65],42)+'）':short(v,65)
   gap+=`我${q.kind==='单选'?'选':'填'}的是“${choice(last.answer)}”，参考答案是“${choice(q.answer.split('|')[0])}”。`
  }else if(!gap)gap='这道题先留在错题本里，重做时再核对关键步骤。'
 }
 if(chosen)gap+=chosen[1]
 const next=chosen?chosen[2]:action
 return {topic,body,gap,next}
}


export function polishRequest({title,body,gap,next}){
 const message='请用第一人称把我的学习记录润色成一篇简短、自然的复盘。保留具体解法和下一步，不推测没有提供的原因、感受或掌握程度。请只返回三段，分别以【方法与收获】【卡在哪里】【下次怎么做】开头，保留这三个标签，缺少依据的段落留空。'
 return [message,'','标题　'+title,'【方法与收获】'+body,'【卡在哪里】'+gap,'【下次怎么做】'+next].join('\n')
}
export function parsePolish(text){
 const parts=text.trim().match(/^【方法与收获】([\s\S]*?)【卡在哪里】([\s\S]*?)【下次怎么做】([\s\S]*)$/)
 if(!parts)return null
 const [body,gap,next]=parts.slice(1).map(s=>s.trim())
 if(!body&&!gap&&!next)return null
 return {body,gap,next}
}
