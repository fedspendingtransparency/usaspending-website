const fs=require('fs'),path=require('path');
const roots=[path.resolve('src/js'),path.resolve('src/_scss'),path.resolve('node_modules')];
const exts=['','.js','.jsx','.json','.scss','.css','.mdx','.md','/index.js','/index.jsx'];
const ex=(p)=>exts.some(e=>{try{return fs.statSync(p+e).isFile();}catch{return false;}});
const bad=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
 if(e.isDirectory())walk(p);else if(/\.jsx?$/.test(e.name)){
  const s=fs.readFileSync(p,'utf8');
  const re=/(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;let m;
  while((m=re.exec(s))){const sp=m[1]||m[2]||m[3];
    if(sp.startsWith('.')){ if(!ex(path.resolve(path.dirname(p),sp)))bad.push(p+' -> '+sp);}
    else if(!sp.startsWith('virtual:')&&!fs.existsSync(path.join('node_modules',sp.split('/').slice(0,sp.startsWith('@')?2:1).join('/')))&&!roots.some(r=>ex(path.join(r,sp)))&&!sp.startsWith('/')&&!sp.startsWith('~')&&!sp.startsWith('@/')&&!sp.includes('?'))bad.push(p+' => '+sp);}
 }}})(process.argv[2]);
console.log(bad.join('\n'));console.log(bad.length);
