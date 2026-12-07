import './public-path';
import {renderOrders} from '../../shared/orders-view';
const instances = new WeakMap();
export async function bootstrap() {}
export async function mount(props) {
  const slot = props.container.querySelector('#app');
  if (!slot) throw new Error('缺少订单应用挂载节点');
  instances.set(props.container,renderOrders(slot,props));
}
export async function unmount(props) { instances.get(props.container)?.(); instances.delete(props.container); }
if (!window.__POWERED_BY_QIANKUN__) renderOrders(document.getElementById('app'),{storeId:'STANDALONE'});
