import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

const [src = 'src', dist = 'dist'] = process.argv.slice(2);
const files = root => fs.readdirSync(root, {recursive:true}).map(f=>f.replaceAll('\\','/'))
  .filter(f => fs.statSync(path.join(root,f)).isFile()).sort();
const sources = files(src).filter(f=>/\.(tsx?|css)$/.test(f));
const sizes = [], edges = [], exports = [], imports = new Set(), packages = new Set();
const sum = nums => nums.reduce((a,b)=>a+b,0);
const windows = new Set();
for (const file of sources) {
  const code = fs.readFileSync(path.join(src,file),'utf8').replaceAll('\r\n','\n');
  const lines = code.trimEnd().split('\n');
  // Repeated six-line windows, ignoring indentation, blanks and comment-only lines.
  const clean = lines.map(l=>l.trim()).filter(l=>l && !/^(\/\/|\/\*|\*|\{\/\*)/.test(l));
  const duplicate = new Set();
  for(let i=5;i<clean.length;i++){
    const key = clean.slice(i-5,i+1).join('\n');
    if(windows.has(key)) for(let j=i-5;j<=i;j++) duplicate.add(j);
    windows.add(key);
  }
  sizes.push({file,lines:lines.length,bytes:Buffer.byteLength(code),clean:clean.length,dup:duplicate.size});
  if(file.endsWith('.css')) continue;
  const ast = ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true);
  function visit(n) {
    const dynamic = ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword;
    const spec = dynamic ? n.arguments[0] : n.moduleSpecifier;
    if(spec && ts.isStringLiteral(spec)){
      const base = path.posix.join(path.posix.dirname(file),spec.text);
      const to = sources.find(f=>[base,base+'.ts',base+'.tsx',base+'/index.ts'].includes(f));
      if(to) edges.push({file,to,kind:dynamic?'lazy':n.importClause?.isTypeOnly||n.isTypeOnly?'type':'static'});
      if(!spec.text.startsWith('.')) packages.add(spec.text.split('/')[0]);
    }
    if(ts.isImportSpecifier(n)||ts.isExportSpecifier(n)) imports.add((n.propertyName||n.name).text);
    if(ts.isPropertyAccessExpression(n)) imports.add(n.name.text);
    if(n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){
      for(const item of n.declarationList?.declarations || [n]) if(item.name) exports.push([file,item.name.getText()]);
    }
    ts.forEachChild(n,visit);
  }
  visit(ast);
}
const group = rows => {
  const count = key => sum(rows.map(r=>r[key]));
  return {files:rows.length,lines:count('lines'),bytes:count('bytes'),clean:count('clean'),dup:count('dup'),
    percent:+(100*count('dup')/count('clean')).toFixed(2)};
};
const reach = (start, lazy=false) => {
  const seen = new Set([start]);
  for(const file of seen) for(const e of edges)
    if(e.file===file && (e.kind==='static'||lazy&&e.kind==='lazy')) seen.add(e.to);
  return seen;
};
const output = files(dist);
const bundle = filter => {
  const bufs = output.filter(f=>filter.test(f)).map(f=>fs.readFileSync(path.join(dist,f)));
  return {files:bufs.length,bytes:sum(bufs.map(b=>b.length)),gzip:sum(bufs.map(b=>gzipSync(b).length))};
};
const scripts = files('scripts').filter(f=>f.endsWith('.mjs')).map(f=>fs.readFileSync('scripts/'+f,'utf8')).join('\n');
console.log(JSON.stringify({
  total:group(sizes), stages:group(sizes.filter(r=>/cinematics\/(?!shared|Anomaly|Generic|Ssr)/.test(r.file))),
  crafts:group(sizes.filter(r=>r.file.includes('/crafts/'))),css:group(sizes.filter(r=>r.file.endsWith('.css'))),
  edges:['static','lazy','type'].map(kind=>[kind,edges.filter(e=>e.kind===kind).length]),
  startup:reach('main.tsx').size,
  maxStaticFanOut:Math.max(...sources.map(file=>edges.filter(e=>e.file===file&&e.kind==='static').length)),
  cycles:edges.filter(e=>e.kind==='static'&&reach(e.to).has(e.file)),
  unreachable:sources.filter(f=>!reach('main.tsx',true).has(f)),
  packages:[...packages], candidates:exports.filter(([,name])=>!imports.has(name)&&!scripts.includes(name)),
  js:bundle(/\.js$/),styles:bundle(/\.css$/),images:bundle(/\.(webp|jpg|png|svg)$/),
  distBytes:sum(output.map(f=>fs.statSync(path.join(dist,f)).size)),
  graph:edges, sizes:sizes.sort((a,b)=>b.bytes-a.bytes)
},null,2));
