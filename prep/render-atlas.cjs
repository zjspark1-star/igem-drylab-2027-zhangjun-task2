'use strict';
// Run after building index.html, then run prepare.cjs and rebuild to embed the plates.
// Requires Node, Playwright and Edge. Reads only the local viewer, with networking disabled.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function main(){
  const browser=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:2440,height:2200},deviceScaleFactor:1,reducedMotion:'reduce'});
    page.on('pageerror',e=>console.error(e));
    // Capture the real viewer instance without exposing it in the distributed app.
    await page.addInitScript(()=>{
      Object.defineProperty(window,'FormaViewer',{configurable:true,set(api){
        Object.defineProperty(window,'FormaViewer',{configurable:true,value:{...api,create(...args){
          return window.plateViewer=api.create(...args);
        }}});
      }});
    });
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await page.click('#forma-guide .cover [data-back]');
    await page.waitForFunction(()=>window.plateViewer && document.querySelector('.f-status').hidden);
    await page.addStyleTag({content:'#viewport{position:fixed!important;inset:0 auto auto 0!important;width:2048px!important;height:2048px!important}'});
    await page.evaluate(()=>window.plateViewer.resize());
    const images={};
    for(const id of ['1EMA','1M17','1BRS']){
      await page.evaluate(id=>FormaUI.setState({id,labels:false,contacts:false},true),id);
      await page.waitForFunction(id=>document.querySelector('#f-id').textContent===id && document.querySelector('.f-status').hidden,id);
      const result=await page.evaluate(async()=>{
        const viewer=window.plateViewer,gl=viewer.raw;
        await viewer.ready();
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        gl.removeAllLabels();
        gl.setBackgroundColor('#000000',0);
        const buffer=document.createElement('canvas'),ctx=buffer.getContext('2d',{willReadFrequently:true});
        let bounds;
        for(let attempt=0;attempt<6;attempt++){
          bounds=undefined;gl.render();
          // Only the molecular WebGL buffer is copied. No HTML, pointer or axis layers.
          const canvas=gl.getCanvas(),w=buffer.width=canvas.width,h=buffer.height=canvas.height;
          if(w<1536||h<1536)throw Error('Unexpected render size '+w+' × '+h);
          ctx.drawImage(canvas,0,0);
          const pixels=ctx.getImageData(0,0,w,h).data;
          let left=w,top=h,right=-1,bottom=-1;
          for(let y=0,i=3;y<h;y++)for(let x=0;x<w;x++,i+=4){
            if(pixels[i]<4)continue;
            if(x<left)left=x;if(x>right)right=x;
            if(y<top)top=y;if(y>bottom)bottom=y;
          }
          if(right<0)throw Error('Empty molecular render');
          if(Math.min(left,top,w-1-right,h-1-bottom)<8){viewer.zoom(.82);continue;}
          const extent=Math.max(right-left+1,bottom-top+1);
          bounds={cx:(left+right+1)/2,cy:(top+bottom+1)/2,extent};
          if(extent<1350&&attempt<3){viewer.zoom(Math.min(1.16,1450/extent));continue;}
          break;
        }
        if(!bounds||bounds.extent<1050)throw Error('Could not obtain a sharp, uncropped transparent render');
        const out=document.createElement('canvas'),size=out.width=out.height=1280;
        const g=out.getContext('2d'),scale=size*.89/bounds.extent;
        g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
        g.drawImage(buffer,size/2-bounds.cx*scale,size/2-bounds.cy*scale,buffer.width*scale,buffer.height*scale);
        if(g.getImageData(0,0,1,1).data[3])throw Error('Expected transparent padding');
        return {url:out.toDataURL('image/webp',.97),extent:bounds.extent};
      });
      if(!result.url.startsWith('data:image/webp;base64,'))throw Error('WebP encoding failed');
      images[id]=result.url;
      console.log(id,'source extent',result.extent,'px → 1280 × 1280 WebP',Math.round(result.url.length*.75/1024),'KiB');
    }
    fs.writeFileSync(path.join(__dirname,'thumbnails.json'),JSON.stringify(images)+'\n');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

