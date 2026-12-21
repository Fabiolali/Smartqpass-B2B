import { createSuccessToasts } from './toast.js';
const copyToast=createSuccessToasts(document.body,{message:'已複製連結',iconSrc:'assets/Icon-checkcircle.svg',theme:'dark'});
const params=new URLSearchParams(location.search);
const posterMode=params.get('mode')==='print';
const compactQR=window.matchMedia('(max-width:600px), (max-width:1000px) and (max-height:500px)');
const merchant=params.get('name')||'ASES';
const booth=params.get('booth')||'A-13';
const number=String(Number(params.get('number'))||30).padStart(4,'0');
for(const id of ['merchant','poster-name'])document.getElementById(id).textContent=merchant;
for(const id of ['booth','poster-booth'])document.getElementById(id).textContent=`${booth} 攤位`;
document.getElementById('number').textContent=number;
document.getElementById('board').hidden=posterMode;
document.getElementById('poster').hidden=!posterMode;
document.getElementById('mode-title').textContent=posterMode?'QR Code 立牌':'取號看板';
for(const id of ['download','print'])document.getElementById(id).hidden=!posterMode;
for(const id of ['fullscreen','copy'])document.getElementById(id).hidden=posterMode;
document.getElementById('preview-note').textContent=posterMode?'設計預覽 · 展示用 QR Code · A4 直式，可列印或下載圖片':'設計預覽 · 展示用 QR Code，號碼為開啟時的展示資料';
const code=window.qrcode(0,'M');code.addData('SMARTQPASS-DEMO-TICKET-ENTRY','Byte');code.make();
const qrSvg=code.createSvgTag({cellSize:8,margin:32,scalable:true});
for(const id of ['qr-code','poster-code'])document.getElementById(id).innerHTML=qrSvg;
const feedback=document.getElementById('feedback');
document.getElementById('copy').onclick=async()=>{try{const shareUrl=new URL(location.href);shareUrl.searchParams.delete('from');await navigator.clipboard.writeText(shareUrl.href);copyToast.show();}catch{}};
document.getElementById('fullscreen').onclick=async()=>{try{await document.body.requestFullscreen()}catch{feedback.textContent='此瀏覽器不支援全螢幕，可將此頁加入主畫面'}};
document.getElementById('print').onclick=()=>window.print();
document.getElementById('download').onclick=async()=>{
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#256cc9';ctx.fillRect(0,0,1240,24);ctx.fillRect(0,1730,1240,24);ctx.textAlign='center';
 const text=(value,y,size,color='#15365a',weight=500)=>{ctx.fillStyle=color;ctx.font=`${weight} ${size}px Arial, sans-serif`;ctx.fillText(value,620,y,1100)};
 ctx.font='500 34px Arial, sans-serif';const badgeWidth=Math.min(1100,ctx.measureText(`${booth} 攤位`).width+64);ctx.fillStyle='#256cc9';ctx.beginPath();ctx.roundRect((1240-badgeWidth)/2,114,badgeWidth,70,35);ctx.fill();text(`${booth} 攤位`,161,34,'#ffffff');text(merchant,297,100,'#15365a',700);text('掃碼取號，精彩不用等',420,44,'#256cc9',700);
 const blob=new Blob([qrSvg],{type:'image/svg+xml'});const src=URL.createObjectURL(blob);const image=new Image();image.src=src;await image.decode();ctx.save();ctx.beginPath();ctx.roundRect(180,500,880,880,58);ctx.clip();ctx.fillStyle='#ffffff';ctx.fillRect(180,500,880,880);ctx.drawImage(image,180,500,880,880);ctx.restore();ctx.beginPath();ctx.roundRect(180,500,880,880,58);ctx.strokeStyle='#e1e5e9';ctx.lineWidth=2;ctx.stroke();URL.revokeObjectURL(src);
 text('掃描 QR Code 領取整理券',1480,38);text('自由逛展，依叫號返回入場',1540,38);text('Powered by SmartQPass',1684,28,'#64748b');
 canvas.toBlob(blob=>{const href=URL.createObjectURL(blob);const a=document.createElement('a');a.href=href;a.download='SmartQPass-取號立牌.png';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)},'image/png');
};
// 預覽與全螢幕使用同一張看板，依可用視窗等比例縮放。
if(!posterMode){
 document.body.classList.add('display-page');
 document.getElementById('preview-note').hidden=true;
 const board=document.getElementById('board');
 const stage=document.createElement('div');stage.className='board-stage';board.before(stage);stage.append(board);
 const fitBoard=()=>{
  const scale=Math.min(stage.clientWidth/1440,stage.clientHeight/900);
  board.style.transform=`translate(-50%,-50%) scale(${Math.max(.01,scale)})`;
 };
 new ResizeObserver(fitBoard).observe(stage);
 document.addEventListener('fullscreenchange',fitBoard);
 fitBoard();
}
// 手機立牌沿用桌面版尺寸，整張等比例縮放，避免內容被裁切。
if(posterMode){
 document.body.classList.add('poster-preview');
 const poster=document.getElementById('poster');const stage=document.createElement('div');stage.className='poster-stage';poster.before(stage);stage.append(poster);
 const fitPoster=()=>{
  if(compactQR.matches){
   stage.style.height='';
   const scale=Math.max(.01,Math.min(stage.clientWidth/595,Math.max(0,stage.clientHeight-32)/poster.offsetHeight));
   poster.style.transform=`translate(-50%,-50%) scale(${scale})`;
  }else if(window.innerWidth<=700){
   const scale=stage.clientWidth/595;poster.style.transform=`translateX(-50%) scale(${scale})`;stage.style.height=`${poster.offsetHeight*scale}px`;
  }else{poster.style.transform='';stage.style.height=''}
 };
 const posterResize=new ResizeObserver(fitPoster);posterResize.observe(poster);posterResize.observe(stage);window.addEventListener('resize',fitPoster);fitPoster();
}
