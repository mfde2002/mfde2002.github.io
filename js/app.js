'use strict';
const byId = id => document.getElementById(id);
const cells = [], example='530070000600195000098000060800060003400803001700020006060000280000419005000080079';
let solved=false, stream=null, hasImage=false, busy=false;
function status(text){byId('message').textContent=text;}
function clearCalculated(){cells.forEach(c=>{if(c.classList.contains('solved'))c.value='';c.classList.remove('solved');c.readOnly=false;});solved=false;}
for(let r=0;r<9;r++)for(let c=0;c<9;c++){
  const input=document.createElement('input');input.className='cell';input.type='text';input.inputMode='numeric';input.maxLength=1;input.autocomplete='off';
  input.setAttribute('aria-label',`Zeile ${r+1}, Spalte ${c+1}`);
  input.addEventListener('input',()=>{input.value=(input.value.match(/[1-9]/)||[''])[0];if(solved)clearCalculated();input.classList.remove('uncertain-cell');status('');});
  byId('grid').appendChild(input);cells.push(input);
}
function board(){return Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>Number(cells[r*9+c].value)||0));}
function allowed(b,r,c,n){for(let k=0;k<9;k++)if(b[r][k]===n||b[k][c]===n)return false;const br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3;for(let i=br;i<br+3;i++)for(let j=bc;j<bc+3;j++)if(b[i][j]===n)return false;return true;}
function valid(b){for(let r=0;r<9;r++)for(let c=0;c<9;c++){const n=b[r][c];if(!n)continue;b[r][c]=0;const ok=allowed(b,r,c,n);b[r][c]=n;if(!ok)return false;}return true;}
function solve(b){let best=null,opts=null;for(let r=0;r<9;r++)for(let c=0;c<9;c++)if(!b[r][c]){const a=[];for(let n=1;n<=9;n++)if(allowed(b,r,c,n))a.push(n);if(!a.length)return false;if(best===null||a.length<opts.length){best=[r,c];opts=a;}}if(best===null)return true;const [r,c]=best;for(const n of opts){b[r][c]=n;if(solve(b))return true;}b[r][c]=0;return false;}
byId('solve').addEventListener('click',()=>{clearCalculated();const b=board();if(!valid(b)){status('Ungültige Vorgaben: doppelte Zahl in einer Zeile, Spalte oder einem 3×3-Block.');return;}const original=b.map(x=>x.slice());if(!solve(b)){status('Keine Lösung gefunden. Bitte erkannte Zahlen prüfen.');return;}cells.forEach((cell,i)=>{const r=Math.floor(i/9),c=i%9;if(!original[r][c]){cell.value=String(b[r][c]);cell.classList.add('solved');}cell.readOnly=true;});solved=true;status('Gelöst! Schwarze Zahlen sind Vorgaben, blaue Zahlen wurden ergänzt.');});
byId('reset').addEventListener('click',()=>{cells.forEach(c=>{c.value='';c.className='cell';c.readOnly=false;});solved=false;status('Raster zurückgesetzt.');});
byId('example').addEventListener('click',()=>{cells.forEach((c,i)=>{c.value=example[i]==='0'?'':example[i];c.className='cell';c.readOnly=false;});solved=false;status('Beispiel geladen.');});
function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}byId('video').srcObject=null;byId('video').hidden=true;byId('snap').disabled=true;byId('stop').disabled=true;}
byId('stop').addEventListener('click',stopCamera);
byId('camera').addEventListener('click',async()=>{try{stopCamera();if(!navigator.mediaDevices?.getUserMedia)throw new Error('Kamera benötigt HTTPS oder localhost.');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});byId('video').srcObject=stream;byId('video').hidden=false;byId('snap').disabled=false;byId('stop').disabled=false;status('Kamera bereit. Sudoku vollständig ins Bild nehmen.');}catch(e){status('Kamera konnte nicht gestartet werden: '+e.message);}});
function setPhoto(img){const canvas=byId('photo'),ctx=canvas.getContext('2d');const scale=Math.min(1,1000/Math.max(img.videoWidth || img.naturalWidth || img.width,img.videoHeight || img.naturalHeight || img.height));canvas.width=Math.round((img.videoWidth || img.naturalWidth || img.width)*scale);canvas.height=Math.round((img.videoHeight || img.naturalHeight || img.height)*scale);ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.hidden=false;hasImage=true;byId('recognize').disabled=false;byId('preview').hidden=true;status('Bild bereit. Jetzt „Sudoku aus Bild erkennen“ auswählen.');}
byId('snap').addEventListener('click',()=>{const v=byId('video');if(!v.videoWidth){status('Kamerabild noch nicht bereit.');return;}setPhoto(v);stopCamera();});
byId('upload').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{if(!file.type.startsWith('image/'))throw new Error('Bitte eine Bilddatei auswählen.');const url=URL.createObjectURL(file);const img=new Image();try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Bild konnte nicht geöffnet werden.'));img.src=url;});setPhoto(img);}finally{URL.revokeObjectURL(url);}}catch(err){status(err.message);}e.target.value='';});
function extractGridInWorker(){
  return new Promise((resolve,reject)=>{
    const worker=new Worker('js/grid-worker.js');
    const timer=setTimeout(()=>finish(new Error('Rastererkennung nach 30 Sekunden abgebrochen.')),30000);
    function finish(error,result){clearTimeout(timer);worker.terminate();if(error)reject(error);else resolve(result);}
    worker.onerror=e=>finish(new Error('Raster-Worker: '+e.message));
    worker.onmessage=e=>{if(e.data.status){status(e.data.status);return;}if(!e.data.ok){finish(new Error(e.data.error));return;}
      const {width,height,pixels}=e.data,canvas=byId('warped');canvas.width=width;canvas.height=height;
      canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
      byId('preview').hidden=false;finish(null);
    };
    const photo=byId('photo'),ctx=photo.getContext('2d',{willReadFrequently:true});
    worker.postMessage(ctx.getImageData(0,0,photo.width,photo.height));
  });
}
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
function makeCellImage(r,c){const source=byId('warped'),size=60,pad=9;const canvas=document.createElement('canvas');canvas.width=120;canvas.height=120;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,120,120);ctx.drawImage(source,c*size+pad,r*size+pad,size-2*pad,size-2*pad,15,15,90,90);
  const image=ctx.getImageData(0,0,120,120),data=image.data;let ink=0;
  for(let y=15;y<105;y++)for(let x=15;x<105;x++){const i=(y*120+x)*4;const v=.299*data[i]+.587*data[i+1]+.114*data[i+2];if(v<150)ink++;const z=v<160?0:255;data[i]=data[i+1]=data[i+2]=z;}
  ctx.putImageData(image,0,0);return {canvas,ink};
}
byId('recognize').addEventListener('click',async()=>{if(!hasImage||busy)return;busy=true;byId('recognize').disabled=true;try{
  status('Raster wird erkannt …');await pause();await extractGridInWorker();await pause();
  if(!window.Tesseract)throw new Error('Tesseract.js konnte nicht geladen werden. Internetverbindung prüfen.');
  status('OCR-Modell wird geladen (erster Start kann dauern) …');await pause();const worker=await Tesseract.createWorker('eng',1,{logger:m=>{const progress=Number.isFinite(m.progress)?` ${Math.round(m.progress*100)}%`:'';status(`OCR wird vorbereitet: ${m.status}${progress}`);}});
  try{await worker.setParameters({tessedit_char_whitelist:'123456789',tessedit_pageseg_mode:Tesseract.PSM.SINGLE_CHAR});
    const values=Array(81).fill(''),uncertain=new Set();let count=0;
    for(let r=0;r<9;r++)for(let c=0;c<9;c++){const i=r*9+c,{canvas,ink}=makeCellImage(r,c);if(ink<25)continue;count++;status(`OCR läuft: Feld ${i+1}/81 (${count} mögliche Zahlenfelder) …`);await pause();const result=await worker.recognize(canvas);const text=result.data.text.trim();const digit=text.match(/[1-9]/);if(digit)values[i]=digit[0];if(!digit||result.data.confidence<65)uncertain.add(i);}
    cells.forEach((cell,i)=>{cell.value=values[i];cell.className=uncertain.has(i)?'cell uncertain-cell':'cell';cell.readOnly=false;});solved=false;
    const b=board();status(`${count} mögliche Zahlenfelder geprüft, ${values.filter(Boolean).length} Ziffern erkannt. ${uncertain.size} Felder sind unsicher (gelb). Bitte alle Vorgaben kontrollieren${valid(b)?' und dann lösen.':'; es gibt widersprüchliche Zahlen.'}`);
  }finally{await worker.terminate();}
}catch(e){status('Erkennung fehlgeschlagen: '+e.message+' Manuelle Eingabe bleibt möglich.');console.error(e);}finally{busy=false;byId('recognize').disabled=!hasImage;}});
window.addEventListener('pagehide',stopCamera);
