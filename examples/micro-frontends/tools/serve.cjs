const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.map':'application/json','.json':'application/json'};
const servers=[['mf-host',4300],['mf-remote',4301],['qiankun-host',4400],['qiankun-remote',4401]].map(([name,port])=>{
 const root=path.resolve(__dirname,'../dist',name);
 return http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Cache-Control','no-store');
  try {const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=path.resolve(root,'.'+pathname);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   const data=await fs.readFile(file);res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);
  }catch{res.writeHead(404);res.end('Not found');}
 }).listen(port,'127.0.0.1',()=>console.log(name+': http://localhost:'+port));
});
for(const event of ['SIGINT','SIGTERM'])process.on(event,()=>{for(const server of servers)server.close();});
