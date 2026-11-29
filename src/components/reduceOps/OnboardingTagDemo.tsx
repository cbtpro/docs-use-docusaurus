import { useState } from 'react'
import { Button, Input, Space, Steps, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

const INTERESTS = ['科技', '体育', '美食', '旅行', '音乐', '电影', '阅读', '游戏']
const FOLLOWS = ['产品更新', '行业资讯', '优惠活动', '社区动态', '官方公告']
const LIKES = ['新手教程', '功能介绍', '案例分享', '视频直播', '线下活动']

/** 改进前：一整张注册表，所有字段堆在一页，用户填到一半就放弃了 */
function OnboardingBefore() {
  const [name, setName] = useState('')
  const [interest, setInterest] = useState('')
  const [follow, setFollow] = useState('')
  const [like, setLike] = useState('')

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Input placeholder="昵称" value={name} onChange={(e) => setName(e.target.value)} />
      <Input placeholder="兴趣（手输或选）" value={interest} onChange={(e) => setInterest(e.target.value)} />
      <Input placeholder="关注（手输或选）" value={follow} onChange={(e) => setFollow(e.target.value)} />
      <Input placeholder="喜欢（手输或选）" value={like} onChange={(e) => setLike(e.target.value)} />
      <Button type="primary" block onClick={() => message.success('注册完成（模拟）')}>
        提交注册
      </Button>
      <Tag color="red">所有字段一页堆满，用户看到长表单直接放弃</Tag>
    </Space>
  )
}

/** 改进后：向导分步，每步只问一类，点标签即选 */
function OnboardingAfter() {
  const [current, setCurrent] = useState(0)
  const [name, setName] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [follows, setFollows] = useState<string[]>([])
  const [likes, setLikes] = useState<string[]>([])

  const toggle = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])
  }

  const steps = [
    {
      title: '基本信息',
      content: (
        <Input placeholder="昵称" value={name} onChange={(e) => setName(e.target.value)} />
      ),
    },
    {
      title: '你的兴趣',
      content: (
        <Space wrap>
          {INTERESTS.map((tag) => (
            <Tag.CheckableTag
              key={tag}
              checked={interests.includes(tag)}
              onChange={() => toggle(interests, tag, setInterests)}
              style={{ fontSize: 14, padding: '4px 12px' }}
            >
              {tag}
            </Tag.CheckableTag>
          ))}
        </Space>
      ),
    },
    {
      title: '想关注什么',
      content: (
        <Space wrap>
          {FOLLOWS.map((tag) => (
            <Tag.CheckableTag
              key={tag}
              checked={follows.includes(tag)}
              onChange={() => toggle(follows, tag, setFollows)}
              style={{ fontSize: 14, padding: '4px 12px' }}
            >
              {tag}
            </Tag.CheckableTag>
          ))}
        </Space>
      ),
    },
    {
      title: '喜欢什么内容',
      content: (
        <Space wrap>
          {LIKES.map((tag) => (
            <Tag.CheckableTag
              key={tag}
              checked={likes.includes(tag)}
              onChange={() => toggle(likes, tag, setLikes)}
              style={{ fontSize: 14, padding: '4px 12px' }}
            >
              {tag}
            </Tag.CheckableTag>
          ))}
        </Space>
      ),
    },
  ]

  const finish = () => {
    message.success(
      `注册完成！已打标签：兴趣 ${interests.length} 个 / 关注 ${follows.length} 个 / 喜欢 ${likes.length} 个（模拟）`,
    )
  }

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <Steps current={current} size="small" items={steps.map((s) => ({ title: s.title }))} />
      <div style={{ minHeight: 120, padding: 16, background: '#fafafa', borderRadius: 6 }}>
        {steps[current].content}
      </div>
      <Space>
        <Button disabled={current === 0} onClick={() => setCurrent(current - 1)}>
          上一步
        </Button>
        {current < steps.length - 1 ? (
          <Button type="primary" onClick={() => setCurrent(current + 1)}>
            下一步
          </Button>
        ) : (
          <Button type="primary" onClick={finish}>
            完成注册
          </Button>
        )}
      </Space>
    </Space>
  )
}

export default function OnboardingTagDemo() {
  return (
    <CompareDemo
      title="注册打标签：长表单 vs 向导分步点标签"
      before={<OnboardingBefore />}
      after={<OnboardingAfter />}
      desc="改进前所有字段堆在一页，用户填到一半就放弃；改进后用向导分四步，每步只问一类，点标签即选，选完自动打上。"
      beforeHint="一页堆满 → 手输 → 提交"
      afterHint="一步一屏 → 点标签 → 下一步"
    />
  )
}
