export function renderOrders(container, {storeId = 'S001', onExport = () => {}} = {}) {
  const root = document.createElement('section');
  root.className = 'orders-panel';
  root.innerHTML = `
    <style>
    .orders-panel{font:14px/1.7 system-ui,sans-serif;color:#20352d;border:1px solid #cbd8d1;border-radius:12px;background:#fff;overflow:hidden}
    .orders-panel .orders-head{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:22px 24px;border-bottom:1px solid #e5ece8}
    .orders-panel h2{font-size:20px;margin:0}.orders-panel .orders-note{color:#708078;font-size:12px}
    .orders-panel button{border:0;background:#186b51;color:#fff;border-radius:7px;padding:10px 16px;cursor:pointer;font:inherit}
    .orders-panel table{width:100%;border-collapse:collapse}.orders-panel th,.orders-panel td{text-align:left;padding:15px 24px;border-bottom:1px solid #edf1ee}
    .orders-panel th{background:#f5f8f6;font-weight:500;color:#708078}.orders-panel .orders-status{padding:14px 24px;background:#f7faf8;margin:0;color:#586c60}
    @media(max-width:500px){.orders-panel th,.orders-panel td{padding:10px}.orders-panel .orders-head{padding:16px;flex-wrap:wrap}}
    </style>
    <div class="orders-head"><div><h2>订单列表</h2><span class="orders-note"></span></div><button type="button">导出订单</button></div>
    <table><thead><tr><th>订单号</th><th>金额</th><th>状态</th></tr></thead><tbody><tr><td>A001</td><td>¥ 128.00</td><td>已完成</td></tr><tr><td>A002</td><td>¥ 256.00</td><td>待发货</td></tr><tr><td>A003</td><td>¥ 64.00</td><td>已完成</td></tr></tbody></table><p class="orders-status">等待操作</p>`;
  root.querySelector('.orders-note').textContent = '订单应用 ' + __DEMO_RELEASE__ + ' · 门店 ' + storeId;
  const button = root.querySelector('button');
  const click = () => { root.querySelector('.orders-status').textContent = '已生成 3 条订单的导出结果（演示数据）'; onExport({storeId,count:3,release:__DEMO_RELEASE__}); };
  button.addEventListener('click',click); container.append(root);
  return () => { button.removeEventListener('click',click); root.remove(); };
}
