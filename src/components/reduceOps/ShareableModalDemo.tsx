import React from 'react';
import { Button, Drawer, Modal, Space } from 'antd';
import { useHistory, useLocation } from '@docusaurus/router';

const orderId = 'SO-1042';
const orderParam = 'demo-order';
const viewParam = 'demo-view';
const caseHash = '#57-通过链接直接打开弹窗或抽屉';

export default function ShareableModalDemo() {
  const history = useHistory();
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  // Links from the original demo omitted the view parameter.
  const view = params.get(orderParam) === orderId
    ? params.get(viewParam) ?? 'modal'
    : null;

  function sharePath(nextView: 'modal' | 'drawer') {
    const nextParams = new URLSearchParams(search);
    nextParams.set(orderParam, orderId);
    nextParams.set(viewParam, nextView);
    return `${pathname}?${nextParams.toString()}${caseHash}`;
  }

  function closeDetails() {
    const nextParams = new URLSearchParams(search);
    nextParams.delete(orderParam);
    nextParams.delete(viewParam);
    history.replace({ pathname, search: nextParams.toString(), hash: caseHash });
  }

  const title = `订单 ${orderId}`;
  const details = (
    <>
      <p>状态：待发货</p>
      <p>商品：演示纸箱，20 件</p>
      <Button onClick={closeDetails}>关闭</Button>
    </>
  );

  return (
    <>
      <Space wrap>
        <Button onClick={() => history.push(sharePath('modal'))}>打开详情弹窗</Button>
        <a href={sharePath('modal')} target="_blank" rel="noopener noreferrer">在新标签页打开弹窗</a>
        <Button onClick={() => history.push(sharePath('drawer'))}>打开详情抽屉</Button>
        <a href={sharePath('drawer')} target="_blank" rel="noopener noreferrer">在新标签页打开抽屉</a>
      </Space>
      <Modal title={title} open={view === 'modal'} onCancel={closeDetails} footer={null}>
        {details}
      </Modal>
      <Drawer title={title} open={view === 'drawer'} onClose={closeDetails}>
        {details}
      </Drawer>
    </>
  );
}
