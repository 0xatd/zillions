import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff2':'font/woff2','.ogg':'audio/ogg','.mp3':'audio/mpeg','.mp4':'video/mp4'};
export async function startReviewServer(){
 const root=resolve(process.env.QA_SERVED_ROOT || new URL('..',import.meta.url).pathname);
 const server=createServer(async(req,res)=>{
  try {
   const path = new URL(req.url, 'http://local').pathname;
   const file = resolve(root, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
   if (!file.startsWith(root + sep)) throw Error('path');
   const bytes = await readFile(file);
   const headers = { 'content-type': types[extname(file)] || 'application/octet-stream' };
   const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
   if (range) {
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
    if (start > end) {
     res.writeHead(416, { 'content-range': `bytes */${bytes.length}` });
     res.end();
     return;
    }
    res.writeHead(206, { ...headers, 'accept-ranges':'bytes', 'content-range': `bytes ${start}-${end}/${bytes.length}`, 'content-length': end - start + 1 });
    res.end(bytes.subarray(start, end + 1));
    return;
   }
   res.writeHead(200, { ...headers, 'accept-ranges':'bytes', 'content-length': bytes.length });
   res.end(bytes);
  } catch {
   res.writeHead(404);
   res.end('Not found');
  }
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {url:`http://127.0.0.1:${server.address().port}`,close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
