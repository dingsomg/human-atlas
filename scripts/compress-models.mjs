import fs from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
const base=new URL('../public/models/',import.meta.url);
for(const name of fs.readdirSync(base).filter(n=>n==='atlas.json')){
 const path=new URL(name,base),atlas=JSON.parse(fs.readFileSync(path));
 let bytes=0;
 for(const c of atlas.chunks){const raw=fs.readFileSync(new URL(c.url.split('/').pop(),base)),zipped=new URL(c.url.split('/').pop()+'.gz',base);
  // Keep a file that is still current, so different zlib versions do not rewrite every chunk.
  const old=fs.existsSync(zipped)?fs.readFileSync(zipped):null,compressed=old&&gunzipSync(old).equals(raw)?old:gzipSync(raw,{level:9});
  c.gzip=c.url+'.gz';c.gzipBytes=compressed.length;fs.writeFileSync(new URL(c.gzip.split('/').pop(),base),compressed);bytes+=compressed.length;}
 fs.writeFileSync(path,JSON.stringify(atlas));console.log(`${name}: ${(bytes/1e6).toFixed(1)} MB compressed download`);
}
