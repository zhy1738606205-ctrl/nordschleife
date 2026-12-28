'use strict';
const el=id=>document.getElementById(id);
const repo='https://github.com/zhy1738606205-ctrl/nordschleife';
function show(text){el('content').innerHTML=text;el('info').showModal()}
el('info').onclose=()=>el('content').replaceChildren();
el('watch').onclick=()=>show('<h2>林间连续弯　·　0:29</h2><video controls autoplay playsinline poster="cabin.jpg" src="replay.mp4"></video><p>Hatzenbach　/　关闭自动驾驶的按键回放。游戏内离线录制，视频帧率不代表实时帧率。</p>');
el('keys').onclick=()=>show('<h2>驾驶操作</h2><dl><dt>W</dt><dd>满油门起步</dd><dt>A / D</dt><dd>左转、右转，先松后换向或直接反打</dd><dt>S</dt><dd>制动，停稳继续按可倒车</dd><dt>空格 / Shift</dt><dd>手刹 / 降挡补油</dd><dt>C / V</dt><dd>切视角 / 换仪表</dd><dt>Q / R</dt><dd>自动驾驶开关 / 回到路面</dd><dt>1 / 2 / 3 / 4</dt><dd>起点、大直道、林间弯、碗状弯</dd><dt>J / K / L</dt><dd>低、中、高画质</dd><dt>P / M</dt><dd>暂停 / 静音</dd></dl><p>建议使用电脑和实体键盘。进入后点一下游戏画面，再按 W。首次加载约 188 MB，浏览器版使用兼容渲染，车漆反光、画面和音效与 Mac 原版有差异。Mac 原版需 macOS 13 以上，采用本地签名，未经 Apple 公证。</p><a target="_blank" rel="noopener" href="'+repo+'/blob/main/guide.md">查看完整说明 ↗</a>');
el('credits').onclick=()=>show('<h2>制作与许可</h2><p>个人制作的非官方模拟驾驶项目。车辆和赛道名称用于识别模拟对象。</p><p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="credits/route.json">衍生路线数据</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a></p><p>©GeoBasis-DE / LVermGeoRP 2026, <a href="https://www.govdata.de/dl-de/by-2-0">dl-de/by-2-0</a>, www.lvermgeo.rlp.de [Daten bearbeitet]</p><p><a href="credits/LICENSE.txt">Godot 4.8</a> · <a href="credits/COPYRIGHT.txt">Jolt 及第三方声明</a> · <a href="credits/OFL.txt">Noto Sans SC 子集</a></p><p>素材来自 <a href="https://polyhaven.com/license">Poly Haven</a>，引擎拟音采用 <a href="https://freesound.org/people/Chippy569/packs/9658/">Chippy569</a> 录音，CC0。</p>');
if(matchMedia('(pointer:coarse)').matches)el('hint').textContent='试驾需要键盘，手机可直接观看回放';
el('leave').onclick=el('again').onclick=()=>location.reload();
el('wide').onclick=async()=>{try{await el('stage').requestFullscreen();el('road').focus()}catch{el('wide').textContent='请用浏览器全屏'}};
if(!el('stage').requestFullscreen)el('wide').hidden=true;
let launched=false,ready=false,failed=false;
function fail(err){
 if(!launched||failed)return;failed=true;console.error(err);
 el('cover').hidden=false;el('state').textContent='试驾加载未完成';
 el('status').textContent=String(err.message||err).slice(0,210);
 el('again').hidden=false;
}
async function readChunk(item,pack){
 for(let i=0;i<3;i++){
  try{
   const res=await fetch(item.file,{cache:i?'reload':'default'});
   if(!res.ok)throw Error('赛道资源暂不可用 · '+res.status);
   const bytes=await res.arrayBuffer();
   if(bytes.byteLength!==item.bytes)throw Error('赛道文件不完整');
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==item.sha256)throw Error('赛道文件校验失败');
   pack.set(new Uint8Array(bytes),item.offset);return;
  }catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,600*(i+1)))}
 }
}
async function play(){
 if(launched)return;launched=true;
 el('home').hidden=true;el('sim').hidden=false;
 if(!window.Engine||!Engine.isWebGLAvailable(2))throw Error('浏览器未启用 WebGL 2，请使用支持硬件加速的电脑浏览器。');
 const cfg=await fetch('track.json').then(x=>x.json());
 let pack=new Uint8Array(cfg.bytes),loaded=0,wasm=0;
 function paint(){
   const n=loaded+wasm;
   document.querySelector('progress').value=100*n/(cfg.bytes+cfg.wasm);
   el('status').textContent=Math.round(n/1e6)+' / '+Math.round((cfg.bytes+cfg.wasm)/1e6)+' MB　·　请保持页面打开';
 }
 const engine=new Engine({executable:'drive',canvas:el('road'),canvasResizePolicy:2,focusCanvas:true,args:['--main-pack','drive.pck'],fileSizes:{'drive.wasm':cfg.wasm},onProgress:n=>{wasm=Math.min(n,cfg.wasm);paint()},onPrintError:s=>{console.warn(s);if(!ready&&/SCRIPT ERROR|FATAL|Cannot instantiate|Parse Error|Failed loading resource: res:\/\/scenes/.test(s))fail(s)},onExit:()=>{if(!ready)fail('浏览器内存或图形资源不足，请关闭其他标签页后重试。');else location.reload()}});
 let index=0;
 async function worker(){while(index<cfg.files.length){const f=cfg.files[index++];await readChunk(f,pack);loaded+=f.bytes;paint()}}
 await Promise.all([engine.init('drive'),worker(),worker(),worker()]);
 el('state').textContent='正在启动驾驶舱';el('status').textContent='正在准备车辆和路面材质';
 await engine.preloadFile(pack,'drive.pck');pack=null;
 await engine.start();
 if(!failed)el('cover').hidden=true;
 el('road').focus();
}
window.addEventListener('trackready',()=>{ready=true;el('cover').hidden=true;el('road').focus()});
window.addEventListener('error',e=>{if(launched&&!ready)fail(e.message)});
el('go').onclick=()=>play().catch(fail);
