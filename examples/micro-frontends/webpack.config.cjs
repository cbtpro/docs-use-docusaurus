const path = require('node:path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const {QiankunWebpackPlugin} = require('@qiankunjs/bundler-plugin');
const {ModuleFederationPlugin} = require('@module-federation/enhanced/webpack');
module.exports = (env = {}, argv = {}) => {
  const targets = [['mf-host','mf/host',4300],['mf-remote','mf/remote',4301],['qiankun-host','qiankun/host',4400],['qiankun-remote','qiankun/remote',4401]];
  return targets.filter(([name]) => !env.target || name === env.target).map(([name,dir,port]) => {
    const plugins = [new HtmlWebpackPlugin({template:path.resolve(__dirname,dir,'index.html')})];
    if (name === 'mf-remote') plugins.push(new ModuleFederationPlugin({name:'orders',filename:'remoteEntry.js',manifest:true,dts:false,exposes:{'./App':'./mf/remote/app.js'}}));
    if (name === 'mf-host') plugins.push(new ModuleFederationPlugin({name:'workbench',manifest:true,dts:false,remotes:{orders:'orders@http://localhost:4301/mf-manifest.json'}}));
    if (name === 'qiankun-remote') plugins.push(new QiankunWebpackPlugin({packageName:'ordersQk'}));
    plugins.push(new webpack.DefinePlugin({__DEMO_RELEASE__:JSON.stringify(process.env.DEMO_RELEASE || 'v1')}));
    return {name,mode:argv.mode || 'development',context:__dirname,entry:'./'+dir+'/index.js',
      output:{path:path.resolve(__dirname,'dist',name),clean:true,filename:'[name].[contenthash:8].js',chunkFilename:'[name].[contenthash:8].js',publicPath:'auto',uniqueName:name,chunkLoadTimeout:8000},
      devtool:'source-map',plugins,
      devServer:{port,host:'127.0.0.1',hot:false,liveReload:false,client:false,historyApiFallback:true,headers:{'Access-Control-Allow-Origin':'*'}},
      performance:{hints:false}};
  });
};
