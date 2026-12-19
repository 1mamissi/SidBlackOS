'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],rom={}
function decode(s){let a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b.buffer}
for(let el of all('[data-icon]'))el.insertAdjacentHTML('afterbegin',icons[el.dataset.icon])
let art=''
for(let j=0;j<65;j++){
 let d=''
 for(let x=-6;x<=366;x+=3){
  let y=90+(.8*j-23)+Math.sin(x*.016+j*.044)*48+Math.cos(x*.032-j*.022)*14
  d+=(x===-6?'M':'L')+x+','+y.toFixed(1)
 }
 art+='<path d="'+d+'" fill="none" stroke="hsl('+(227-j*.97)+',90%,'+(58+j*.38)+'%)" stroke-width=".73" opacity="'+(.45+.45*Math.sin(j*.044))+'"/>'
}
$('wave').innerHTML=art
let transfer=null,vm=null,state='off',tab=0,action,readyTimer,alive=0,session=0,queue=[],sending=false
const term=new Terminal({fontSize:13,theme:{background:'#050707',foreground:'#dbe2e4',green:'#bcff77',brightGreen:'#bcff77'},fontFamily:'monospace',disableStdin:true,scrollback:1500,cols:44,rows:24})
term.open($('tty'));term.writeln('SidBlackOS VM\r\n请在「主机」启动 Linux。')
function fit(){if(tab!==1)return;let w=$('tty').clientWidth-18,h=$('tty').clientHeight-18;let cell=term._core?._renderService?.dimensions?.css?.cell;let x=Math.max(28,Math.floor(w/(cell?.width||8))),y=Math.max(4,Math.floor(h/(cell?.height||16)));term.resize(x,y);term.refresh(0,y-1)}
function change(n){tab=n;all('section').forEach((x,i)=>x.hidden=i!==n);all('nav button').forEach((x,i)=>x.classList.toggle('sel',i===n));if(n===1)requestAnimationFrame(fit);if(n===3)catalog();if(n===2)requestAnimationFrame(paintCode)}
all('nav button').forEach((x,i)=>x.onclick=()=>change(i));change(0)
window.addEventListener('resize',fit)
function msg(title,text,label,fn){$('title').textContent=title;$('details').textContent=text;$('details').scrollTop=0;$('confirm').textContent=label||'知道了';action=fn;$('modal').hidden=false}
$('close').onclick=()=>$('modal').hidden=true
$('confirm').onclick=()=>{$('modal').hidden=true;if(action)action()}
$('info').onclick=()=>msg('SidBlackOS VM 3.0','本地 x86 模拟器 · v86 + WebAssembly\nLinux 6.12 · Alpine 3.21 精简用户空间\nBash / BusyBox / Python 3.12\n\nAPK 工具在虚拟机外读取手选文件。文件管理器通过第二串口访问客体 /work。没有共享目录、联网权限或宿主命令接口。root 仅在客体内有效。\n\n请使用保存并关闭来保存进度，退出或被系统回收可能丢失会话。脚本库单独保存在应用内，清除数据或卸载会删除草稿。\n\n请勿运行来历不明的代码。模拟环境不能保证绝对安全。','开源组件与许可',()=>msg('第三方许可','v86 0.5.494 · xterm.js 5.5 · Lucide\n启动文件取自 external-sandbox-v86 0.4.0，已重建 initramfs，未使用其代理、网络及共享模块。以下为上游说明及许可。\n\n'+packageNotes+'\n'+notices))
function status(s){
 state=s;let label={off:'已关机',boot:'正在引导',on:'运行中',pause:'已暂停',fail:'启动异常'}[s]
 document.body.classList.toggle('running',s==='on')
 $('state').textContent=label;$('status').textContent='ttyS0  ·  '+label
 $('start').textContent={off:'启动虚拟机',on:'进入终端',pause:'恢复运行',boot:'查看启动日志',fail:'重新启动'}[s]
 $('start').insertAdjacentHTML('afterbegin',icons[s==='off'?'power':s==='pause'?'play':'terminal'])
 $('tools').hidden=s==='off';$('pause').hidden=s!=='on'&&s!=='pause';$('pause').textContent=s==='pause'?'恢复':'暂停'
 $('cmd').disabled=s!=='on';$('cmd').placeholder=s==='on'?'输入命令，回车发送':label
}
status('off')
function fail(e){clearTimeout(readyTimer);status('fail');term.writeln('\r\n启动失败：'+String(e).slice(0,150)+'\r\n请返回主机重试。')}
window.addEventListener('unhandledrejection',e=>{if(state==='boot')fail(e.reason)})
function start(){
 change(1);if(state==='fail')return location.reload()
 if(state==='pause')resume()
 if(state!=='off')return
 term.reset();status('boot');term.writeln('\x1b[92mSID / 0'+slot+'\x1b[0m   Linux 6.12 · i686\r\n[1/3] Loading local image ...')
 let script=document.createElement('script');script.src='images.js';script.onerror=()=>fail('无法加载本地镜像')
 script.onload=()=>{try{
 term.writeln('[2/3] Initializing '+profile.ram+' MiB ...')
 vm=new V86({wasm_fn:async env=>(await WebAssembly.instantiate(rom.core,env)).instance.exports,uart1:true,memory_size:profile.ram<<20,vga_memory_size:2<<20,bios:{buffer:rom.bios},vga_bios:{buffer:rom.vgaBios},bzimage:{buffer:rom.bzimage},initrd:{buffer:rom.initrd},cmdline:'console=ttyS0,115200 quiet loglevel=3 rdinit=/init panic=-1 acpi=off pci=nomsi sidwork='+profile.disk,net_device:{type:'none'},disable_mouse:true,disable_keyboard:true,disable_speaker:true,autostart:false})
 vm.add_listener('emulator-ready',restoreBoot)
 vm.add_listener('serial1-output-byte',receive);let pending=[],line=''
 vm.add_listener('serial0-output-byte',v=>{
 if(pending.length<32768)pending.push(v)
 if(transfer){transfer.line=(transfer.line+String.fromCharCode(v)).slice(-40)
 if(transfer.line.endsWith('::VM-READY::')){let payload=transfer.data;transfer=null;send(payload)}}
 if(state==='boot'){line=(line+String.fromCharCode(v)).slice(-120);if(line.includes('/work# ')){clearTimeout(readyTimer);status('on');alive=Date.now()}}
 })
 setInterval(()=>{if(pending.length){term.write(new Uint8Array(pending));pending=[]}},24)
 }catch(e){fail(e)}}
 document.head.append(script)
 readyTimer=setTimeout(()=>{if(state==='boot')fail('引导超时')},240000)
}
$('start').onclick=start
function resume(){if(state==='pause'){vm.run();status('on');pump()}}
$('pause').onclick=async()=>{if(state==='on'){if(requests.size||queue.length||transfer)return msg('请等待传输完成','当前正在与虚拟机通信。');await vm.stop();status('pause')}else resume()}
$('reset').onclick=()=>term.clear()
function send(s){if(state!=='on')return;queue.push(...new TextEncoder().encode(s));pump()}
function pump(){if(state!=='on'||sending||!queue.length)return;sending=true;if(state==='on')vm.serial_send_bytes(0,new Uint8Array(queue.splice(0,24)));setTimeout(()=>{sending=false;pump()},8)}
let historyList=[],cursor=0
$('form').onsubmit=e=>{e.preventDefault();if(state!=='on')return;let q=$('cmd');if(q.value){historyList.push(q.value);cursor=historyList.length}send(q.value+'\r');q.value='';q.focus()}
all('#short button').forEach((el,i)=>{el.onmousedown=e=>e.preventDefault();el.onclick=()=>{
 if(i===0){queue=[];transfer=null}
 let q=$('cmd')
 if(i===7&&q.value){q.value=q.value.slice(0,-1);return}
 if(i===1&&q.value){send(q.value);q.value=''}
 send(['\x03','\t','\x1b','\x1b[A','\x1b[B','\x1b[D','\x1b[C','\x7f'][i])
}})
let docs=JSON.parse(localStorage.getItem('drafts')||'null')||[
 {name:'hello.sh',code:'#!/bin/bash\necho "Hello, Sid Black"\nuname -sr\nfor n in 1 2 3; do\n  echo "$n squared = $((n*n))"\ndone\n'},
 {name:'isolation.sh',code:'#!/bin/sh\necho "Network devices:"\nls /sys/class/net\necho "Mounted filesystems:"\nmount\necho "Memory:"\nfree -m\n'}]
let selected=0
function save(){requestAnimationFrame(()=>window.paintCode?.());try{localStorage.setItem('drafts',JSON.stringify(docs));$('saved').textContent='已保存在应用内 · '+new TextEncoder().encode(docs[selected].code).length+' B'}catch(e){$('saved').textContent='草稿未保存，请备份'}}
function pick(i){selected=i;$('files').replaceChildren();docs.forEach((d,j)=>{let b=document.createElement('button');b.textContent=d.name||'未命名';b.className=i===j?'sel':'';b.onclick=()=>pick(j);$('files').append(b)});$('name').value=docs[i].name;$('code').value=docs[i].code;$('files').children[i].scrollIntoView({block:'nearest',inline:'nearest'});save()}
pick(0)
$('name').oninput=()=>{docs[selected].name=$('name').value;$('files').children[selected].textContent=$('name').value||'未命名';save()}
$('code').oninput=()=>{docs[selected].code=$('code').value;save()}
$('new').onclick=()=>{docs.push({name:'script'+(docs.length+1)+'.sh',code:'#!/bin/bash\n'});pick(docs.length-1)}
$('remove').onclick=()=>msg('删除脚本？',docs[selected].name,'删除',()=>{docs.splice(selected,1);if(!docs.length)docs.push({name:'new.sh',code:''});pick(0)})
$('exec').onclick=()=>{
 if(state!=='on')return msg('等待 Linux 启动','启动后请再次点击运行。','打开虚拟机',start)
 if(queue.length)return msg('串口忙','请等上次传输完成。')
 let bytes=new TextEncoder().encode(docs[selected].code.replace(/\r\n?/g,'\n'))
 if(bytes.length>16384||!bytes.length)return msg('脚本长度','单次支持 1 到 16384 字节。')
 let data=btoa(String.fromCharCode(...bytes)).match(/.{1,64}/g).join('\r')
 change(1)
 if(transfer)return
 const job={line:'',data:data+'\r.\r'}
 transfer=job
 setTimeout(()=>{if(job===transfer){transfer=null;term.writeln('\r\n未收到客体确认，请回到 Bash 提示符后重试。')}},8000)
 send('\x15/bin/sidrun '+bytes.length+' '+(isPy()?'python3':'bash')+'\r')
}
