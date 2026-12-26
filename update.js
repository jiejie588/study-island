export const currentVersion='1.1.2'
const unsupported='当前浏览器不支持应用更新。请在手机系统浏览器里打开知屿。'
const incomplete='新版未完整下载，原有记录已保留。请稍后重试。'
export function register(){
 if(!('serviceWorker'in navigator))return Promise.reject(Error(unsupported))
 return navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
}
function installedVersion(worker){
 return new Promise(resolve=>{
  if(!worker)return resolve(null)
  const channel=new MessageChannel()
  const finish=version=>{clearTimeout(timeout);channel.port1.close();resolve(version)}
  const timeout=setTimeout(()=>finish(null),2000)
  channel.port1.onmessage=e=>finish(e.data)
  worker.postMessage('version',[channel.port2])
 })
}
function activation(worker){
 return new Promise((resolve,reject)=>{
  function done(){
   if(!['activated','redundant'].includes(worker.state))return
   worker.removeEventListener('statechange',done)
   if(worker.state==='activated')resolve()
   else reject(Error(incomplete))
  }
  worker.addEventListener('statechange',done)
  done()
 })
}
async function synchronize(report){
 if(!('serviceWorker'in navigator))throw Error(unsupported)
 if(!navigator.onLine)throw Error('当前离线，联网后可重试。已下载的练习仍可使用。')
 report('正在核对最新版本…')
 const response=await fetch('./release.json?check='+Date.now(),{cache:'no-store'})
 if(!response.ok)throw Error('暂时无法访问更新服务，请稍后重试。')
 const {version}=await response.json()
 if(!/^\d+\.\d+\.\d+$/.test(version))throw Error(incomplete)
 const reg=await register()
 if(!reg.installing&&!reg.waiting)await reg.update()
 const next=reg.installing||reg.waiting||reg.active
 if(!next)throw Error(incomplete)
 if(next.state!=='activated'){
  report('正在下载并核对 '+version+' 版，请保持联网…')
  await activation(next)
 }
 const controller=navigator.serviceWorker.controller
 if(!controller||await installedVersion(controller)!==version)throw Error(incomplete)
 return version
}
export async function checkUpdate(button,status,repair=false){
 if(button.disabled)return
 button.disabled=true
 let timer,expired=false
 function report(message){if(!expired)status.textContent=message}
 try{
  const version=await Promise.race([synchronize(report),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('连接超时，请检查网络后重试。')),30000)
  })])
  if(repair){
   report('已核对并启用 '+version+' 版。请返回知屿。')
   document.querySelector('#return').focus()
  }else if(currentVersion===version){
   report('已是最新版本 '+version+'，离线资源已就绪。')
  }else{
   report('新版 '+version+' 已就绪。')
   if(status.isConnected&&confirm('新版已准备好，现在重新加载？已保存的答题记录会保留。'))location.reload()
  }
 }catch(err){
  report(err.name==='Error'?err.message:'更新未完成，请检查网络或稍后重试。无需清空数据。')
 }finally{
  expired=true
  clearTimeout(timer)
  button.disabled=false
 }
}
