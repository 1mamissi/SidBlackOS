'use strict'
const slot=Number(localStorage.slot||1),profile=JSON.parse(localStorage['profile'+slot]||'{"ram":192,"disk":48}'),key='vm3-'+slot
let saved={},busy=false,viewId=0
function storage(op,k,val){
 return new Promise((ok,no)=>{
 let open=indexedDB.open('sid-vm3',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('states')
 open.onerror=()=>no(open.error)
 open.onsuccess=()=>{
 const db=open.result,t=db.transaction('states',op==='get'?'readonly':'readwrite'),s=t.objectStore('states'),r=op==='put'?s.put(val,k):s[op](k)
 t.oncomplete=()=>{db.close();ok(r.result)}
 t.onabort=()=>{db.close();no(t.error)}
 }})
}
function hint(){
 $('vmid').textContent='VM  /  0'+slot
 $('spec').textContent='x86  ·  '+profile.ram+' MiB  ·  Python 3.12'
 $('memo').textContent=saved.main?'进度保存于 '+new Date(saved.main).toLocaleString():'工作盘 '+profile.disk+' MiB　·　退出前请保存进度'
 if(state==='off'&&saved.main)$('start').lastChild.textContent='继续上次会话'
}
function syncMeta(){saved=JSON.parse(localStorage['meta'+key]||'{}');hint()}
syncMeta()
async function restoreBoot(){
 try{
 const rec=saved.main?await storage('get',key+'main'):null
 if(saved.main&&!rec)throw Error('无法找到已保存的状态，请从独立备份恢复。')
 if(rec){
 term.writeln('[3/3] Restoring ...')
 const data=await new Response(rec.blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 await vm.restore_state(data);clearTimeout(readyTimer);vm.run();status('on')
 term.writeln('会话已恢复。按回车刷新当前提示符。')
 }else{term.writeln('[3/3] Starting kernel ...');vm.run()}
 }catch(e){fail(e)}
}
function cover(t){busy=true;msg(t,'操作期间请保持应用在前台。');$('close').hidden=$('confirm').hidden=true}
function uncover(){busy=false;$('modal').hidden=true;$('close').hidden=$('confirm').hidden=false}
async function setRecord(k,rec){
 await storage(rec?'put':'delete',key+k,rec)
 if(rec)saved[k]=rec.time;else delete saved[k]
 localStorage['meta'+key]=JSON.stringify(saved);hint()
}
async function snapshot(k='main',exit=false){
 if(busy||!['on','pause'].includes(state)||queue.length||transfer||requests.size)return msg('暂时无法保存','请等虚拟机启动、文件读写或脚本传输完成。')
 const was=state==='on'
 cover('正在保存…')
 try{
 if(was){await vm.stop();status('pause')}
 const data=await vm.save_state()
 const blob=await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
 await setRecord(k,{blob,time:Date.now()})
 if(exit)return location.reload()
 uncover();panelVM()
 }catch(e){uncover();msg('保存失败',String(e)+'\n请检查可用空间，当前会话仍在。')}
 finally{if(was&&(!exit||!busy))resume()}
}
$('stop').onclick=()=>snapshot('main',true)
function item(parent,tag,txt,cls){let n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;parent.append(n);return n}
function btn(parent,name,fn,cls){let n=item(parent,'button',name,cls);n.onclick=fn;return n}
function openPanel(name){
 change(3);$('catalog').hidden=true;$('toolpage').hidden=false;$('toolname').textContent=name;viewId++;return $('work')
}
function panelVM(){
 const w=openPanel('虚拟机与快照'),off=state==='off'
 item(w,'p','每台虚拟机独立保存会话，脚本草稿共用。切换前请先保存并关闭。')
 let r=item(w,'div','','row')
 for(let j=1;j<=3;j++){
 const n=btn(r,'VM 0'+j,()=>{localStorage.slot=j;location.reload()})
 n.disabled=!off||slot===j;if(slot===j)n.style.color='var(--lime)'
 }
 item(w,'h3','VM 0'+slot+'  ·  配置')
 for(const [field,title,opts] of [['ram','内存',[192,256,320]],['disk','工作盘上限',[24,48,96]]]){
 let row=item(w,'div','','row');item(row,'p',title)
 let s=item(row,'select','');s.id=field
 for(let v of opts)s.add(new Option(v+' MiB',v,false,v===profile[field]))
 s.disabled=!off||!!saved.main||!!saved.backup
 s.onchange=()=>{profile[field]=+s.value;localStorage['profile'+slot]=JSON.stringify(profile);hint()}
 }
 item(w,'p','工作盘按需占用内存。仅空白关机环境可修改配置。')
 for(const [k,name] of [['main','上次进度'],['backup','独立备份']]){
 item(w,'h3',name);item(w,'p',saved[k]?new Date(saved[k]).toLocaleString():'暂未保存')
 const r=item(w,'div','','row')
 if(['pause','on'].includes(state)){
 btn(r,k==='main'?'保存进度':'创建备份',()=>saved[k]?msg('覆盖'+name+'？','当前状态将替换旧记录。','保存',()=>snapshot(k)):snapshot(k))
 }
 if(k==='backup'&&saved[k]&&off)btn(r,'恢复备份',()=>msg('恢复备份？','上次进度将被备份覆盖。','恢复',async()=>{try{let b=await storage('get',key+k);if(!b)throw Error('未找到备份');await setRecord('main',b);location.reload()}catch(e){msg('恢复失败',String(e))}}))
 if(off&&saved[k])btn(r,k==='main'?'重置进度':'删除备份',()=>msg('删除'+name+'？','这份记录将永久清除，另一份记录不受影响。','确认删除',async()=>{await setRecord(k,null);location.reload()}),'warn')
 }
 if(!off)btn(w,'放弃本次更改并关闭',()=>msg('放弃未保存的更改？','已保存的快照仍会保留。','放弃',()=>location.reload()),'warn')
 item(w,'p','快照包含内存及文件，仅保存在本机应用内。清除应用数据或卸载会删除所有记录。')
}
let seq=0,rx='',requests=new Map()
function receive(v){
 if(v!==10){if(rx.length<180000)rx+=String.fromCharCode(v);return}
 try{const [i,err,result]=JSON.parse(rx),job=requests.get(i);if(job){requests.delete(i);clearTimeout(job.timer);err?job.no(Error(err)):job.ok(result)}}catch{}
 rx=''
}
function rpc(op,p='',...args){
 return new Promise((ok,no)=>{
 if(state!=='on'||busy)return no(Error('请先启动或恢复虚拟机'))
 if(requests.size)return no(Error('正在处理上一个请求，请稍后重试'))
 let i=++seq,buf=enc.encode(JSON.stringify([i,op,p,...args])+'\n'),pos=0
 let timer=setTimeout(()=>{requests.delete(i);no(Error('客体响应超时，请重试'))},45000)
 requests.set(i,{ok,no,timer})
 function next(){if(!requests.has(i))return;if(state==='on'){vm.serial_send_bytes(1,buf.subarray(pos,pos+32));pos+=32}if(pos<buf.length)setTimeout(next,8)}
 next()})
}
function askBoot(){if(state==='on')return false;msg('需要运行中的虚拟机','启动或恢复后，再打开这项功能。','进入终端',start);return true}
function failMsg(e){msg('操作未完成',String(e))}
async function browse(path=''){
 if(askBoot())return
 const w=openPanel('文件管理'),id=viewId
 item(w,'b','/work/'+path,'path')
 const actions=item(w,'div','','row')
 if(path)btn(actions,'上级',()=>browse(path.split('/').slice(0,-1).join('/')))
 btn(actions,'新建',()=>editFile(path))
 btn(actions,'刷新',()=>browse(path))
 const text=item(w,'p','正在读取…')
 try{
 const list=await rpc('list',path)
 if(id!==viewId||!text.isConnected)return
 text.textContent=list.length?list.length+' 项'+(list.length>=150?' · 仅显示前 150 项':''):'空目录'
 for(const [name,dir,size] of list){
 const full=path?path+'/'+name:name
 const row=item(w,'div','','entry')
 const b=btn(row,'',async()=>{
 if(dir)return browse(full)
 try{const c=await rpc('read',full);if(id===viewId&&row.isConnected)editFile(path,name,c)}catch(e){failMsg(e)}
 })
 b.innerHTML=icons[dir?'folder-lock':'file-text']
 let meta=item(b,'span',name);item(meta,'sub',dir?'目录':size+' B')
 btn(row,'•••',()=>{
 msg(name,'只操作虚拟机内的文件。','返回')
 let box=$('details')
 btn(box,'压缩为 tar.gz',()=>operate('pack'))
 if(!dir&&name.endsWith('.tar.gz'))btn(box,'解压至新目录',()=>operate('unpack'))
 btn(box,dir?'删除空目录':'删除文件',()=>msg('确认删除？',full,'删除',()=>operate('delete')),'warn')
 async function operate(op){$('modal').hidden=true;text.textContent='处理中…';try{await rpc(op,full);if(row.isConnected)browse(path)}catch(e){text.textContent='操作失败';failMsg(e)}}
 })
 }
 }catch(e){text.textContent=String(e)}
}
function editFile(path,name='',code=''){
 const w=openPanel(name?'编辑文件':'新建文件或目录')
 btn(w,'‹ 返回 /work/'+path,()=>browse(path))
 const n=item(w,'input','');n.value=name;n.disabled=!!name;n.placeholder='文件名或目录名'
 const t=item(w,'textarea','');t.value=code;t.placeholder='UTF-8 文本，最多 16 KiB';t.spellcheck=false
 async function saveFile(folder){
 if(!n.value.trim()||/[\/\x00-\x1f]/.test(n.value)||['.','..'].includes(n.value))return msg('请使用有效名称','不能包含 / 或控制字符。')
 try{await rpc(folder?'mkdir':'write',(path?path+'/':'')+n.value,t.value,!!name);browse(path)}catch(e){failMsg(e)}
 }
 btn(w,'保存文件',()=>saveFile(false),'primary')
 if(!name)btn(w,'新建空目录',()=>saveFile(true))
 btn(w,'复制到脚本库',()=>{docs.push({name:n.value||'copy.sh',code:t.value});change(2);pick(docs.length-1)})
 item(w,'p','写入虚拟机后，退出前记得保存进度。')
}
function monitor(){
 if(askBoot())return
 const w=openPanel('资源监视器'),block=item(w,'div',''),tip=item(w,'p','正在读取客体数据…')
 let prev
 async function update(){
 if(!block.isConnected||tab!==3||state!=='on')return
 try{
 const [cpu,total,avail,size,free,uptime]=await rpc('stats')
 let d=cpu.map((n,i)=>n-(prev?.[i]||0)),sum=d.reduce((a,b)=>a+b,0)
 block.replaceChildren()
 function meter(name,ratio,label){const row=item(block,'div','','row');item(row,'b',name);item(row,'i',label);let bar=item(block,'progress','');bar.max=1;bar.value=ratio}
 const ratio=sum?1-(d[3]+d[4])/sum:0
 meter('虚拟 CPU',ratio,prev?Math.round(ratio*100)+'%':'采样中')
 meter('内存',1-avail/total,((total-avail)/1024).toFixed(1)+' / '+Math.round(total/1024)+' MiB')
 meter('/work',1-free/size,((size-free)/1048576).toFixed(2)+' / '+Math.round(size/1048576)+' MiB')
 tip.textContent='客体运行 '+uptime+' 秒　·　每 3 秒采样'
 prev=cpu
 }catch(e){tip.textContent=String(e)}
 setTimeout(update,3000)
 }
 update()
}
function logPage(){
 const w=openPanel('运行日志')
 item(w,'p','本次会话的终端回滚记录，最多约 1500 行。关机后不保留。')
 btn(w,'刷新',logPage)
 const b=term.buffer.active
 let out=item(w,'pre',Array.from({length:b.length},(_,j)=>b.getLine(j).translateToString(true)).join('\n').trimEnd(),'logs')
 out.scrollTop=out.scrollHeight
}
function diffPage(){
 let w=openPanel('逐行比较'),a=item(w,'textarea',''),b=item(w,'textarea','')
 a.placeholder='原文';b.placeholder='修改后'
 let out=item(w,'pre','','logs')
 btn(w,'比较相同行号的内容',()=>{
 let l=a.value.split('\n'),r=b.value.split('\n'),lines=[]
 for(let i=0;i<Math.max(l.length,r.length);i++)if(l[i]!==r[i])lines.push('L'+(i+1)+'\n− '+(l[i]??'〈无〉')+'\n+ '+(r[i]??'〈无〉'))
 out.textContent=lines.join('\n\n')||'内容一致'
 },'primary')
}
function device(){
 let w=openPanel('运行环境')
 item(w,'pre','WebView 报告的设备信息\n\n逻辑处理器　'+(navigator.hardwareConcurrency||'—')+'\n屏幕像素　'+Math.round(screenWidth()*devicePixelRatio)+' × '+Math.round(window.screen.height*devicePixelRatio)+'\n像素比　'+devicePixelRatio+'\n\n'+navigator.userAgent+'\n\n客体　Alpine Linux 3.21 / i686\n内核　6.12.114-0-virt\n内存　'+profile.ram+' MiB\n工作盘　'+profile.disk+' MiB','logs')
 function screenWidth(){return window.screen.width}
}
for(const [icon,title,fn,desc] of [
 ['folder-lock','文件管理',()=>browse(),'管理 /work、编辑文本、压缩与解压'],
 ['layers','虚拟机与快照',panelVM,'切换环境、配置容量、保存与恢复'],
 ['cpu','资源监视器',monitor,'查看客体 CPU、内存与工作盘'],
 ['file-text','运行日志',logPage,'查看本次终端输出'],
 ['copy','逐行比较',diffPage,'按行号比较两段文本'],
 ['laptop','运行环境',device,'设备和虚拟机配置']]){
 for(const where of $('quick').children.length<4?['quick','links']:['links']){
 const b=btn($(where),'',fn)
 b.innerHTML=icons[icon]+'<div>'+title+(where==='links'?'<sub>'+desc+'</sub>':'')+'</div>'+(where==='links'?icons['chevron-right']:'')
 }}
function isPy(){return /\.py$/i.test(docs[selected].name)}
$('newpy').onclick=()=>{docs.push({name:'script'+(docs.length+1)+'.py',code:'import sys\nprint(sys.version)\nfor n in range(1, 6):\n    print(n, n ** 2)\n'});pick(docs.length-1)}
const codeBox=$('code')
function syncScroll(){$('paint').scrollTop=codeBox.scrollTop;$('paint').scrollLeft=codeBox.scrollLeft;$('nums').scrollTop=codeBox.scrollTop}
function paintCode(){
 const s=codeBox.value
 $('exec').textContent='运行 '+(isPy()?'Python 3':'Bash')+' 脚本'
 $('nums').textContent=s.split('\n').map((_,i)=>i+1).join('\n')+'\n '
 let h=s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 $('paint').innerHTML=(s.length>20000?h:h.replace(/#[^\n]*|"[^"\n]*"|'[^'\n]*'|\b(?:def|import|from|return|if|then|else|elif|fi|for|in|while|do|done|print|echo|class|try|except|with|as|True|False|None|range|[0-9]+)\b/g,m=>'<span class="'+(m[0]==='#'?'comment':/['"]/.test(m[0])?'str':'kw')+'">'+m+'</span>'))+'\n '
 syncScroll()
}
codeBox.onscroll=syncScroll
codeBox.addEventListener('input',e=>{
 if(e.inputType!=='insertLineBreak')return
 const before=codeBox.value.slice(0,codeBox.selectionStart-1).split('\n').pop()
 let indent=before.match(/^[ \t]*/)[0]+(/(:|\bthen|\bdo)\s*$/.test(before)?'    ':'')
 if(indent){codeBox.setRangeText(indent,codeBox.selectionStart,codeBox.selectionEnd,'end');codeBox.oninput()}
})
paintCode()
const packageNotes="Alpine v3.21/main/x86  https://dl-cdn.alpinelinux.org/alpine/v3.21/main/x86/\nSource recipes: https://gitlab.alpinelinux.org/alpine/aports/-/tree/3.21-stable/main/\n\ngdbm-1.24-r0.apk\nurl = https://www.gnu.org/software/gdbm/\norigin = gdbm\ncommit = cf76e1b436494c60e0c188400007dbf78bbff5f0\nlicense = GPL-3.0-or-later\n\nlibbz2-1.0.8-r6.apk\nurl = https://sourceware.org/bzip2/\norigin = bzip2\ncommit = 33283848034c9885d984c8e8697c645c57324938\nlicense = bzip2-1.0.6\n\nlibcrypto3-3.3.7-r2.apk\nurl = https://www.openssl.org/\norigin = openssl\ncommit = a254386dfe34f70a05bdb8b2a3d7a5b20b6f076e\nlicense = Apache-2.0\n\nlibexpat-2.11.0-r0.apk\nurl = https://libexpat.github.io/\norigin = expat\ncommit = b2ef7d241ffea91949adb9f1cb3dd158e325974f\nlicense = MIT\n\nlibffi-3.8.2-r0.apk\nurl = https://sourceware.org/libffi/\norigin = libffi\ncommit = 427b75608d74f1379013bf70af44e64ee4c5e160\nlicense = MIT\n\nlibgcc-14.2.0-r4.apk\nurl = https://gcc.gnu.org\norigin = gcc\ncommit = 1a03a2a9c9e77f1a07d48b6f6805e72c8c63c03f\nlicense = GPL-2.0-or-later AND LGPL-2.1-or-later\n\nlibpanelw-6.5_p20241006-r3.apk\nurl = https://invisible-island.net/ncurses/\norigin = ncurses\ncommit = 2cf24c798675a7f7deb2603c350d4adc7b59c8bb\nlicense = X11\n\nlibssl3-3.3.7-r2.apk\nurl = https://www.openssl.org/\norigin = openssl\ncommit = a254386dfe34f70a05bdb8b2a3d7a5b20b6f076e\nlicense = Apache-2.0\n\nlibstdc++-14.2.0-r4.apk\nurl = https://gcc.gnu.org\norigin = gcc\ncommit = 1a03a2a9c9e77f1a07d48b6f6805e72c8c63c03f\nlicense = GPL-2.0-or-later AND LGPL-2.1-or-later\n\nmpdecimal-4.0.0-r0.apk\nurl = https://www.bytereef.org/mpdecimal/index.html\norigin = mpdecimal\ncommit = 2eb73f6cb661fb3582606482331ad083155f18e8\nlicense = BSD-2-Clause\n\npython3-3.12.16-r0.apk\nurl = https://www.python.org/\norigin = python3\ncommit = c8a95d62be52f67eea6f352d9407de796446df71\nlicense = PSF-2.0\n\nsqlite-libs-3.48.0-r4.apk\nurl = https://www.sqlite.org/\norigin = sqlite\ncommit = ee0eac4d746e3a414cacb3186b3577ccc4342c07\nlicense = blessing\n\nxz-libs-5.8.5-r0.apk\nurl = https://tukaani.org/xz/\norigin = xz\ncommit = 72d3c0c786a88a31a62cecf20379a47242a4dbf3\nlicense = GPL-2.0-or-later AND 0BSD AND Public-Domain AND LGPL-2.1-or-later\n\nzlib-1.4-r0.apk\nurl = https://zlib.net/\norigin = zlib\ncommit = d3332621d44c2c4cf52e52217b16674db190212c\nlicense = Zlib\n";
