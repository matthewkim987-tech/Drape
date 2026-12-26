// regression set: every product tested so far, through the website reader, front view
const p=require('/tmp/t/node_modules/puppeteer-core'),fs=require('fs');const tag=process.argv[2]||'base';fs.mkdirSync('/tmp/reg/'+tag,{recursive:true});
const J=n=>require('/tmp/xt/'+n+'.json').img;
const chartW='Inches\nProduct label | XS | S | M | L | XL | 2XL | 3XL\nChest | 32 1/2–34" | 34 1/2–36" | 36 1/2–39" | 39 1/2–42 1/2" | 43–46 1/2" | 47–51" | 51 1/2–56"';
const T=[
 {k:'barca',name:'FC Barcelona 2024/25 Third Jersey',img:['barca'],kind:'a t-shirt',z:'upper'},
 {k:'nike_barca',name:'FC Barcelona 2026/27 Match Away Jersey',img:['nk'],kind:'a t-shirt',z:'upper'},
 {k:'nike_barca_small',name:'FC Barcelona 2026/27 Match Away Jersey',img:['nk2'],kind:'a t-shirt',z:'upper'},
 {k:'bayern',name:'FC Bayern Munich 23/24 Home Jersey',img:['bay'],kind:'a t-shirt',z:'upper'},
 {k:'wiesn',name:'FC Bayern 26/27 Wiesn Jersey',img:['wz0','wz1','wz2'],kind:'a t-shirt',z:'upper',chart:chartW},
 {k:'cheetos',name:"Cheetos Flamin' Hot Logos Pajama Pants",img:['pj2'],kind:'trousers',z:'full'},
 {k:'carhartt',name:'Iconic J140 Firm Duck Active Jac',img:['cj'],kind:'a zip-up jacket',z:'upper'},
 {k:'nuptse_black',name:'Supreme The North Face Nuptse Jacket (FW26) Black',img:['np3'],kind:'a zip-up jacket',z:'upper'},
 {k:'nuptse_red',name:'Supreme The North Face Nuptse Jacket (FW26) Red',img:['nr'],kind:'a zip-up jacket',z:'upper'}];
const only=process.argv[3]?process.argv[3].split(','):null;
(async()=>{const b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const t of T){if(only&&!only.includes(t.k))continue;const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.setViewport({width:1400,height:1000});
 await pg.evaluateOnNewDocument(kind=>{window.__kind=kind;try{localStorage.clear()}catch(e){}},t.kind);
 await pg.goto('http://localhost:8099/drape/reg.html');await new Promise(r=>setTimeout(r,2500));
 await pg.evaluate(([t,imgs])=>window.postMessage({type:'drape-import',payload:{id:t.k,name:t.name,url:'https://example.com/'+t.k,store:'example.com',sizes:['S','M','L','XL'],photos:imgs,charts:[],chartText:t.chart||''}},'*'),[t,t.img.map(J)]);
 let ok=false;for(let i=0;i<40&&!ok;i++){await new Promise(r=>setTimeout(r,1000));ok=await pg.evaluate(()=>!!(window.__t&&__t.P&&__t.P.on&&__t.P.builtWith))}
 await new Promise(r=>setTimeout(r,1500));
 const info=await pg.evaluate(()=>{const P=__t.P;return{cat:P.cat,pat:P.spec.fabric.pattern,surf:!!P.spec.surface,dec:(P.spec.decals||[]).map(d=>d.pos+' '+(+d.w).toFixed(1)),fit:P.spec.fit,neck:P.spec.neckline,sizes:(P.sizes||[]).length}});
 await pg.evaluate(()=>window.scrollTo(0,0));await pg.click(`[data-z=${t.z}]`);await pg.evaluate(()=>{__t.V.angle=10;__t.V.el=6;__t.refresh(1)});await new Promise(r=>setTimeout(r,4500));await pg.evaluate(()=>window.scrollTo(0,0));
 await pg.screenshot({path:`/tmp/reg/${tag}/${t.k}.png`,clip:{x:90,y:60,width:520,height:t.z==='full'?900:640}});
 console.log(t.k,JSON.stringify(info),errs.length?'ERR '+errs[0]:'');await pg.close()}
await b.close()})();
