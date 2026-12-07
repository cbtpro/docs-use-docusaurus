import {loadMicroApp} from 'qiankun';
import {createShell} from '../../shared/shell';
const ui = createShell('qiankun 3 / HTML Entry',4400);
let app;
ui.open.addEventListener('click',async () => {
  ui.buttons(true,false); ui.message('正在加载订单子应用…');
  try {
    app=loadMicroApp({name:'orders-app',entry:'http://localhost:4401/',container:ui.slot,props:ui.props},{sandbox:{styleIsolation:true},loadTimeout:8000});
    await app.mountPromise; ui.message('订单子应用已通过 HTML Entry 挂载');
  } catch (error) {
    console.error(error);
    if (app) { try { await app.unload(); } catch (cleanupError) { console.error(cleanupError); } }
    app=undefined; ui.message('订单子应用加载失败。请确认 4401 端口可访问；恢复后刷新页面重试。');
  } finally { ui.buttons(false,Boolean(app)); }
});
ui.close.addEventListener('click',async () => {
  ui.buttons(true,true);
  try { await app.unmount(); await app.unload(); app=undefined; ui.message('订单子应用已卸载并释放实例资源'); }
  catch (error) { console.error(error); ui.message('卸载失败，保留实例句柄；可刷新页面恢复'); }
  finally { ui.buttons(false,Boolean(app)); }
});
