'use strict';
function orderCorners(points){const sums=points.map(p=>p.x+p.y),diffs=points.map(p=>p.y-p.x);return [points[sums.indexOf(Math.min(...sums))],points[diffs.indexOf(Math.min(...diffs))],points[sums.indexOf(Math.max(...sums))],points[diffs.indexOf(Math.max(...diffs))]];}
async function loadOpenCv(){
 importScripts('https://docs.opencv.org/4.x/opencv.js');
 let cv=self.cv;
 if(!cv)throw new Error('OpenCV konnte nicht geladen werden.');
 if(typeof cv.Mat!=='function'){
  await new Promise((resolve,reject)=>{
   if(typeof cv.then==='function')cv.then(module=>{cv=module;resolve();},reject);
   else{
    const previous=cv.onRuntimeInitialized;
    cv.onRuntimeInitialized=()=>{if(previous)previous();resolve();};
   }
  });
 }
 if(!cv||typeof cv.Mat!=='function')throw new Error('OpenCV wurde geladen, aber nicht initialisiert.');
 self.cv=cv;
}
self.onmessage=async event=>{
 const mats=[];const keep=m=>{mats.push(m);return m;};
 try{
  self.postMessage({status:'OpenCV wird geladen …'});
  await loadOpenCv();
  const cv=self.cv;
  const image=event.data;
  const src=keep(cv.matFromImageData(image)),gray=keep(new cv.Mat()),bin=keep(new cv.Mat()),contours=keep(new cv.MatVector()),hier=keep(new cv.Mat());
  cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY);
  cv.adaptiveThreshold(gray,bin,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY_INV,15,3);
  cv.findContours(bin,contours,hier,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
  let points=null,area=0;
  for(let i=0;i<contours.size();i++){
   const contour=contours.get(i);
   try{const a=cv.contourArea(contour);if(a<area||a<src.rows*src.cols*.035)continue;
    const poly=new cv.Mat();try{cv.approxPolyDP(contour,poly,cv.arcLength(contour,true)*.025,true);
     if(poly.rows===4&&cv.isContourConvex(poly)){const p=[];for(let j=0;j<4;j++)p.push({x:poly.data32S[j*2],y:poly.data32S[j*2+1]});points=p;area=a;}
    }finally{poly.delete();}
   }finally{contour.delete();}
  }
  if(!points)throw new Error('Kein viereckiges Raster gefunden. Bitte ein kontrastreicheres Foto verwenden.');
  const flat=orderCorners(points).flatMap(p=>[p.x,p.y]);
  const source=keep(cv.matFromArray(4,1,cv.CV_32FC2,flat)),dest=keep(cv.matFromArray(4,1,cv.CV_32FC2,[0,0,539,0,539,539,0,539]));
  const transform=keep(cv.getPerspectiveTransform(source,dest)),output=keep(new cv.Mat());
  cv.warpPerspective(src,output,transform,new cv.Size(540,540),cv.INTER_LINEAR,cv.BORDER_CONSTANT,new cv.Scalar(255,255,255,255));
  const pixels=new Uint8ClampedArray(output.data);
  self.postMessage({ok:true,width:540,height:540,pixels},[pixels.buffer]);
 }catch(error){self.postMessage({ok:false,error:error.message||String(error)});}
 finally{mats.reverse().forEach(m=>m.delete());}
};
