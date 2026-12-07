const webpack=require('webpack');
const WebpackDevServer=require('webpack-dev-server');
const configs=require('../webpack.config.cjs')();
const group=process.argv[2],servers=[];
async function stop() { await Promise.allSettled(servers.map(server=>server.stop())); }
process.on('SIGINT',()=>stop().then(()=>process.exit(0))); process.on('SIGTERM',()=>stop().then(()=>process.exit(0)));
(async()=>{for (const config of configs.filter(item=>!group||item.name.startsWith(group+'-'))) {
  const {devServer,...build}=config;
  const server=new WebpackDevServer(devServer,webpack(build)); servers.push(server); await server.start();
}})().catch(async error=>{console.error(error);await stop();process.exitCode=1;});
