export function createShell(kind, port) {
  document.title = kind + ' · 门店工作台';
  document.body.innerHTML = `
    <style>
    *{box-sizing:border-box}body{margin:0;background:#eff3f0;color:#24382e;font:15px/1.7 system-ui,-apple-system,"PingFang SC",sans-serif}
    .shell-top{background:#193f31;color:#e4f1e9;padding:18px 32px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}.shell-top strong{font-size:18px}.shell-top span{font-size:13px;opacity:.8}
    main{width:min(100% - 40px,980px);margin:40px auto}.eyebrow{font-size:12px;letter-spacing:.12em;color:#668274}h1{font-size:30px;line-height:1.3;margin:8px 0 12px}.description{color:#64776b;margin:0 0 24px}
    .shell-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:18px}button{font:inherit;border:1px solid #b9cbc0;border-radius:7px;background:#fff;color:#234c39;padding:9px 16px;cursor:pointer}button:disabled{opacity:.45;cursor:default}
    .shell-message{min-height:28px;color:#4c6c58;font-size:13px;margin:16px 0}.shell-slot:empty{min-height:160px;border:1px dashed #b5c8bc;border-radius:12px;display:grid;place-items:center;color:#789082}.shell-slot:empty::after{content:'订单应用尚未挂载'}footer{font-size:12px;color:#829386;margin-top:22px}
    @media(max-width:500px){.shell-top{padding:14px 20px}main{margin:24px auto}h1{font-size:25px}}
    </style>
    <header class="shell-top"><strong>门店工作台</strong><span></span></header>
    <main><div class="eyebrow"></div><h1>让订单模块独立交付</h1><p class="description">主应用保留导航和操作区，订单内容由另一份构建提供。</p>
    <div class="shell-actions"><button id="open" type="button">加载订单应用</button><button id="close" type="button" disabled>卸载订单应用</button><button id="reload" type="button">刷新页面</button></div>
    <p class="shell-message" role="status">尚未加载远端</p><div class="shell-slot"></div><footer>同一份订单视图 · 本地演示数据 · 不调用业务接口</footer></main>`;
  document.querySelector('.shell-top span').textContent = '主应用 localhost:' + port + ' · 门店 S001';
  document.querySelector('.eyebrow').textContent = kind;
  const open = document.getElementById('open'), close = document.getElementById('close');
  document.getElementById('reload').addEventListener('click',() => location.reload());
  return {open,close,slot:document.querySelector('.shell-slot'),
    message(text) { document.querySelector('.shell-message').textContent = text; },
    buttons(busy,mounted) { open.disabled=busy||mounted; close.disabled=busy||!mounted; },
    props:{storeId:'S001',onExport(result) { document.querySelector('.shell-message').textContent='主应用收到导出通知：'+result.storeId+'，共 '+result.count+' 条'; }}};
}
