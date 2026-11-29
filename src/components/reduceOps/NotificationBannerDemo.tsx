import { useState } from 'react'
import { Button, Col, Modal, Row, Space, Tag } from 'antd'
import { NotificationOutlined, CustomerServiceOutlined } from '@ant-design/icons'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import CompareDemo from './CompareDemo'

// 促销活动 banner
const PROMO_BANNERS = [
  { id: 1, text: '周年庆：满 200 减 30', color: '#fff7e6' },
  { id: 2, text: '618 预售开启', color: '#fff7e6' },
  { id: 3, text: '会员日双倍积分', color: '#fff7e6' },
]
// 产品动态 banner
const PRODUCT_BANNERS = [
  { id: 4, text: '批量导出报表上线', color: '#e6f4ff' },
  { id: 5, text: '新版权限管理灰度中', color: '#e6f4ff' },
  { id: 6, text: '移动端支持离线填报', color: '#e6f4ff' },
]
// 系统通知 banner（一整排）
const NOTICE_BANNERS = [
  { id: 7, text: '周六 22:00 系统维护', color: '#fff1f0' },
  { id: 8, text: '密码策略 30 天后生效', color: '#fff1f0' },
  { id: 9, text: 'API 限流调整公告', color: '#fff1f0' },
]

/** 横向滚动 banner 宫格 */
function BannerGrid({ title, banners }: { title: string; banners: { id: number; text: string; color: string }[] }) {
  return (
    <div
      style={{
        borderRadius: 8,
        overflow: 'hidden',
        border: '1px solid #f0f0f0',
      }}
    >
      <div style={{ padding: '8px 12px', background: '#fafafa', fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
        {title}
      </div>
      <Swiper
        modules={[Autoplay, Pagination]}
        autoplay={{ delay: 2500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop
        style={{ height: 60 }}
      >
        {banners.map((b) => (
          <SwiperSlide key={b.id}>
            <div
              style={{
                padding: '12px 16px',
                background: b.color,
                fontSize: 13,
                height: '100%',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {b.text}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}

/** 改进前：多个弹窗接连弹出，用户点关闭都来不及 */
function NotificationBefore() {
  const [modals, setModals] = useState<number[]>([1])

  const close = (id: number) => setModals((m) => m.filter((x) => x !== id))

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Button danger onClick={() => setModals([1, 2, 3])}>
        模拟弹三个通知（看效果）
      </Button>
      <Tag color="red">弹窗一个接一个，用户点关闭的速度赶不上弹出的速度</Tag>
      {modals.map((id) => (
        <Modal
          key={id}
          open={modals.includes(id)}
          title={`通知 ${id}`}
          onCancel={() => close(id)}
          footer={<Button onClick={() => close(id)}>我知道了</Button>}
        >
          这是第 {id} 条弹窗通知，必须点「我知道了」才能关掉。
        </Modal>
      ))}
    </Space>
  )
}

/** 改进后：错落布局——第一排固定宫格、第二排左右两个滚动 banner、第三排一整排滚动 banner */
function NotificationAfter() {
  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      {/* 第一排：左侧固定宫格（紧急公告 + 帮助中心） */}
      <Row gutter={[12, 12]}>
        <Col span={12}>
          <div
            style={{
              padding: '16px',
              background: '#e6f4ff',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
            }}
          >
            <NotificationOutlined style={{ fontSize: 28, color: '#1677ff' }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>紧急公告</div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>账号异常立即处理</div>
            </div>
          </div>
        </Col>
        <Col span={12}>
          <div
            style={{
              padding: '16px',
              background: '#f6ffed',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
            }}
          >
            <CustomerServiceOutlined style={{ fontSize: 28, color: '#52c41a' }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>帮助中心</div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>常见问题与教程</div>
            </div>
          </div>
        </Col>
      </Row>

      {/* 第二排：左右两个横向滚动 banner */}
      <Row gutter={[12, 12]}>
        <Col span={12}>
          <BannerGrid title="促销活动" banners={PROMO_BANNERS} />
        </Col>
        <Col span={12}>
          <BannerGrid title="产品动态" banners={PRODUCT_BANNERS} />
        </Col>
      </Row>

      {/* 第三排：一整排横向滚动 banner 通知 */}
      <BannerGrid title="系统通知" banners={NOTICE_BANNERS} />

      <Tag color="green">固定宫格 + 错落滚动 banner，不打断用户操作</Tag>
    </Space>
  )
}

export default function NotificationBannerDemo() {
  return (
    <CompareDemo
      title="通知展示：弹窗轰炸 vs 金刚区错落布局"
      before={<NotificationBefore />}
      after={<NotificationAfter />}
      desc="改进前多个弹窗接连弹出；改进后第一排固定宫格、第二排左右两个滚动 banner、第三排一整排滚动 banner，错落展示不打断操作。"
      beforeHint="弹窗接连弹出 → 用户不停点关闭"
      afterHint="固定宫格常驻 → 滚动 banner 错落展示"
    />
  )
}
