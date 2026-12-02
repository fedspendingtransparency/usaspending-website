const fs=require('fs'),path=require('path');
const {parse}=require(path.resolve('node_modules/@babel/parser'));
const out=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
 if(e.isDirectory())walk(p);else if(/\.(jsx?|mjs)$/.test(e.name)){
  try{parse(fs.readFileSync(p,'utf8'),{sourceType:'module',plugins:['jsx','classProperties','dynamicImport','optionalChaining']});}catch(err){out.push(p+': '+err.message);}}}})(process.argv[2]);
console.log(out.join('\n'));console.log(out.length+' failures');
