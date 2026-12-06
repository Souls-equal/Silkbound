const fs=require("fs"),path=require("path"),{minify}=require("terser");
(async()=>{
 const files=["src/rooms/kernel.js","src/rooms/ch1.js","src/rooms/loader.js","hooks/library.js"].filter(f=>fs.existsSync(f));
 let before=0,after=0;
 for(const f of files){
   const src=fs.readFileSync(f,"utf8");
   const r=await minify(src,{compress:{passes:2},mangle:false,format:{comments:false}});
   const out=f.replace(/\.js$/,".min.js");
   fs.writeFileSync(out,r.code);
   before+=src.length; after+=r.code.length;
   console.log(path.basename(f).padEnd(16),String(src.length).padStart(7),"->",String(r.code.length).padStart(6));
 }
 console.log("total",before,"->",after,"B");
})();
