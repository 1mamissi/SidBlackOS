'use strict'
const kits=[
 ['APK 检查','package-open','查看包名、版本、架构与声明权限'],
 ['文件指纹','fingerprint','计算 SHA-256，核对文件是否一致'],
 ['文本转换','binary','UTF-8 与 Base64 双向转换'],
 ['JSON 格式化','braces','检查语法、缩进或压缩'],
 ['时间戳','timer','秒、毫秒与手机本地时间'],
 ['Linux 常用命令','terminal','查看系统、磁盘与内存命令']]
$('policy').onclick=()=>msg('隔离范围','Linux 没有外网和共享目录。保存并关闭会在应用内存储整机状态，包含程序与文件。脚本库单独保存在应用内。\n\n文件工具在 Android 应用内运行，只读取你主动选择的文件，不会转交给 Linux 或上传。APK 只做静态解析，不能运行，也不能证明其安全。')
function catalog(){$('catalog').hidden=false;$('toolpage').hidden=true;$('work').replaceChildren();$('utilities').scrollTop=0}
$('backtools').onclick=catalog;$('more').onclick=()=>change(3)
kits.forEach(([name,icon,desc],i)=>{
 for(const id of ['links']){
 const b=document.createElement('button');b.innerHTML=icons[icon]+'<div>'+name+(id==='links'?'<sub>'+desc+'</sub>':'')+'</div>'+(id==='links'?icons['chevron-right']:'');b.onclick=()=>{change(3);tool(i)};$(id).append(b)
 }})
$('cmd').addEventListener('paste',e=>{
 let text=e.clipboardData?.getData('text/plain')
 if(!text||!/[\n\r]/.test(text))return
 e.preventDefault()
 msg('检测到多行内容','新建一份脚本草稿并保留换行。你可以检查后再运行。','转到脚本',()=>{
 change(2);docs.push({name:'paste'+(docs.length+1)+'.sh',code:text.replace(/\r\n?/g,'\n')});pick(docs.length-1)})
})
const enc=new TextEncoder(),dec=new TextDecoder(),hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
function tool(i){
 $('catalog').hidden=true;$('toolpage').hidden=false;$('toolname').textContent=kits[i][0]
 const w=$('work'),out=document.createElement('div');out.id='output'
 if(i<2){
 w.innerHTML='<p>'+(i===0?'选择单个 APK 安装文件。只在本地读取清单，不安装、不运行，不判断是否有病毒。':'选择本地文件计算 SHA-256。限 96 MiB 以内。')+'</p><input type=file hidden id=pickfile><button class=primary id=pickbtn>选择文件</button>'
 const picker=$('pickfile'),btn=$('pickbtn')
 btn.onclick=()=>picker.click()
 picker.onchange=async()=>{
 let f=picker.files[0];if(!f)return
 btn.disabled=true;out.textContent='正在读取…'
 try{
 let result=''
 if(i===0)result=await inspect(f)
 else{
 if(f.size>96*1024**2)throw Error('文件超过 96 MiB。')
 result=hex(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))
 }
 out.textContent=f.name+'\n'+f.size.toLocaleString()+' B\n\n'+result
 }catch(e){out.textContent='无法处理该文件。'+(e.message||'请重新选择。')}
 finally{picker.value='';btn.disabled=false}
 }
 }else if(i===2||i===3){
 w.innerHTML='<textarea id=source maxlength=64000 placeholder="粘贴内容" spellcheck=false></textarea><div class=row><button id=one>'+(i===2?'编码':'格式化')+'</button><button id=two>'+(i===2?'解码':'压缩')+'</button></div>'
 for(let j of [0,1])$(j?'two':'one').onclick=()=>{
 const s=$('source').value
 try{if(i===3){let r=JSON.parse(s);if(!j&&s.length>12000)throw Error('请缩短输入后再格式化');out.textContent=JSON.stringify(r,null,j?0:2)}
 else if(j)out.textContent=new TextDecoder('utf-8',{fatal:true}).decode(decode(s.trim()))
 else{let a=enc.encode(s),b='';for(let k=0;k<a.length;k+=4096)b+=String.fromCharCode(...a.slice(k,k+4096));out.textContent=btoa(b)}
 }catch(e){out.textContent='转换失败 · '+e.message}}
 }else if(i===4){
 w.innerHTML='<p>输入 10 位秒数或 13 位毫秒数</p><div class=row><input id=stamp inputmode=numeric maxlength=13><button id=now>当前时间</button></div>'
 const update=()=>{let s=$('stamp').value;if(!/^(\d{10}|\d{13})$/.test(s)){out.textContent='请输入 10 或 13 位数字';return}let d=new Date(Number(s)*(s.length===10?1000:1));out.textContent=d.toLocaleString()+'\n\nUTC\n'+d.toISOString()}
 $('stamp').oninput=update;$('now').onclick=()=>{$('stamp').value=Date.now();update()};$('now').click()
 }else{
 w.innerHTML='<p>点选可以填入终端，按回车后执行。</p>'
 for(const [title,cmd] of [['系统版本','uname -a'],['可用内存','free -m'],['磁盘空间','df -h'],['当前目录','ls -lah'],['进程列表','ps'],['可用命令','busybox --list']]){
 const b=document.createElement('button');b.style='width:100%;margin:8px 0;justify-content:space-between';b.innerHTML=title+'<i>'+cmd+'</i>';b.onclick=()=>{if(state!=='on')return msg('请先启动虚拟机','启动完成后再选择命令。','打开虚拟机',start);change(1);$('cmd').value=cmd};w.append(b)}
 }
 w.append(out)
}
function check(v){if(!v)throw Error('文件结构异常或暂不支持此格式。')}
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
async function inspect(file){
 const read=async(a,n)=>{check(a>=0&&a+n<=file.size);return new Uint8Array(await file.slice(a,a+n).arrayBuffer())}
 let len=Math.min(file.size,65557),tail=view(await read(file.size-len,len)),k=len-22
 while(k>=0&&(tail.getUint32(k,true)!==0x06054b50||k+22+tail.getUint16(k+20,true)!==len))k--
 check(k>=0)
 const size=tail.getUint32(k+12,true),pos=tail.getUint32(k+16,true)
 check(size<16*1024**2&&size>0)
 const table=await read(pos,size),t=view(table),arches=new Set()
 let addr=-1,method,clen,ulen
 for(let j=0;j<size;){
 check(t.getUint32(j,true)===0x02014b50)
 let l=t.getUint16(j+28,true),s=dec.decode(table.subarray(j+46,j+46+l))
 if(s==='AndroidManifest.xml'){check(addr<0);addr=t.getUint32(j+42,true);method=t.getUint16(j+10,true);clen=t.getUint32(j+20,true);ulen=t.getUint32(j+24,true)}
 let m=s.match(/^lib\/([a-zA-Z0-9_-]{1,32})\/[^/]+\.so$/);if(m)arches.add(m[1])
 j+=46+l+t.getUint16(j+30,true)+t.getUint16(j+32,true);check(j<=size)
 }
 check(addr>=0&&clen<=4194304&&ulen<=4194304)
 let hdr=view(await read(addr,30));check(hdr.getUint32(0,true)===0x04034b50)
 let raw=await read(addr+30+hdr.getUint16(26,true)+hdr.getUint16(28,true),clen)
 if(method===8){
 let reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 raw=new Uint8Array(ulen);let n=0
 try{for(;;){let chunk=await reader.read();if(chunk.done)break;check(n+chunk.value.length<=ulen);raw.set(chunk.value,n);n+=chunk.value.length}check(n===ulen)}finally{reader.cancel().catch(()=>{})}
 }else check(method===0&&clen===ulen)
 let a=view(raw),u16=o=>a.getUint16(o,true),u32=o=>a.getUint32(o,true)
 check(u16(0)===3&&u32(4)===ulen)
 let str=()=>'',fields=Object.create(null),perms=new Set()
 for(let j=u16(2);j<ulen;){
 let type=u16(j),hs=u16(j+2),n=u32(j+4);check(n>=8&&j+n<=ulen&&hs<=n)
 if(type===1){
 let base=j+u32(j+20),utf8=u32(j+16)&256,count=u32(j+8),offsets=j+hs,end=j+n
 str=id=>{if(id===0xffffffff)return '';check(id<count);let at=base+u32(offsets+id*4),l
 if(utf8){at+=raw[at]&128?2:1;l=raw[at++];if(l&128)l=((l&127)<<8)+raw[at++]}
 else{l=u16(at);at+=2;if(l&32768){l=(l&32767)*65536+u16(at);at+=2}l*=2}
 check(at+l<=end);return new TextDecoder(utf8?'utf-8':'utf-16le').decode(raw.subarray(at,at+Math.min(l,1024)))}
 }else if(type===258){
 let tag=str(u32(j+20)),off=j+16+u16(j+24),step=u16(j+26),total=u16(j+28)
 check(step>=20&&off+step*total<=j+n)
 if(['activity','activity-alias','service','provider','receiver'].includes(tag))fields.components=(Number(fields.components)||0)+1;
 if(['manifest','uses-sdk','uses-permission','uses-permission-sdk-23'].includes(tag)){
 for(let z=0;z<total;z++,off+=step){
 let key=str(u32(off+4)),v=u32(off+16),value=raw[off+15]===3?str(v):raw[off+15]===1?'资源引用':String(v)
 if(tag.startsWith('uses-permission')){if(key==='name'&&perms.size<1024)perms.add(value)}else fields[key]=value
 }}
 }j+=n
 }
 check(fields.package)
 return '包名\n'+fields.package+'\n\n版本　'+(fields.versionName||'—')+' ('+(fields.versionCode||'—')+')\n最低 SDK　'+(fields.minSdkVersion||'—')+'\n目标 SDK　'+(fields.targetSdkVersion||'—')+'\n原生库　'+([...arches].join(', ')||'未发现常规 .so')+'\n组件数　'+(fields.components||0)+'\n\n声明权限（'+perms.size+'）\n'+([...perms].join('\n')||'未发现')+'\n\n'+await certInfo(read,pos)+'\n\n清单信息未经签名验证，权限声明不代表已获授权。'
}
// Read the first certificate for display only. This does not verify the APK.
async function certInfo(read,pos){
 try{
 const footer=await read(pos-24,24)
 if(dec.decode(footer.subarray(8))!=='APK Sig Block 42')return '未找到 v2/v3 数据'
 const size=Number(view(footer).getBigUint64(0,true))
 check(size>=24&&size<=4194304)
 const block=await read(pos-size-8,size+8),v=view(block)
 check(Number(v.getBigUint64(0,true))===size)
 function entry(data,at=0){
 const end=at+4+view(data).getUint32(at,true)
 check(end<=data.length);return data.subarray(at+4,end)
 }
 for(let j=8;j<size-16;){
 const length=Number(v.getBigUint64(j,true)),kind=v.getUint32(j+8,true)
 check(length>=4&&j+8+length<=size-16)
 if([0x7109871a,0xf05368c0].includes(kind)){
 const signers=entry(block.subarray(j+12,j+8+length)),signed=entry(entry(signers)),ders=entry(signed,entry(signed).length+4),der=entry(ders)
 check(der.length>0)
 return (kind===0x7109871a?'v2':'v3')+' 首张证书 SHA-256\n'+hex(await crypto.subtle.digest('SHA-256',der))
 }
 j+=8+length
 }
 }catch{}
 return '未能读取'
}
