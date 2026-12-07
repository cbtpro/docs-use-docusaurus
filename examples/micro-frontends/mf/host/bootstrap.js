import {createShell} from '../../shared/shell';
const ui = createShell('Module Federation Enhanced 2.9.7',4300);
let dispose;
ui.open.addEventListener('click',async () => {
  ui.buttons(true,false); ui.message('正在加载订单远端…');
  try { const {mount} = await import('orders/App'); dispose=mount(ui.slot,ui.props); ui.message('订单模块已通过 Manifest 与远程容器加载'); }
  catch (error) { console.error(error); ui.message('订单模块加载失败。请确认 4301 端口可访问；恢复后刷新页面重试。'); }
  finally { ui.buttons(false,Boolean(dispose)); }
});
ui.close.addEventListener('click',() => { dispose?.(); dispose=undefined; ui.message('订单视图已卸载；远端模块代码仍可能保留在运行时缓存中'); ui.buttons(false,false); });
