const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setContent('<div id="stage" style="position:relative;width:640px;height:460px"></div>');
 for(const f of ['viewer/vendor','data/data','viewer/viewer'])await p.addScriptTag({path:path.join(__dirname,'../src',f+'.js')});
 console.log(await p.evaluate(async()=>{
 const v=FormaViewer.create('#stage'),results={};
 for(const [id,d] of Object.entries(FormaData)){
 v.loadPDB(d.pdb);await v.ready();
 const a=v.raw.selectedAtoms({}), expected=d.pdb.split('\n').filter(x=>/^(ATOM  |HETATM)/.test(x)).length;
 const img=new Image();img.src=v.exportPNG();await img.decode();
 const c=document.createElement('canvas');c.width=160;c.height=115;
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,160,115);
 const colors=new Set(new Uint32Array(ctx.getImageData(0,0,160,115).data.buffer)).size;
 if(colors<10||a.length!==expected||a.some(x=>x.resn==='HOH')||[...new Set(a.map(x=>x.chain))].sort().join()!==d.chains.join()||(d.target&&!a.some(x=>x.resn===d.target)))throw Error(id+' failed '+a.length+'/'+expected+' colors '+colors);
 results[id]={atoms:a.length,colors};
 }return results;
 }));assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
