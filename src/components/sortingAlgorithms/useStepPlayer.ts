import { useCallback, useEffect, useState } from 'react'

/** idle 未开始、playing 播放中、paused 暂停、finished 已播完 */
export type PlayState = 'idle' | 'playing' | 'paused' | 'finished'

export interface StepPlayer<T> {
  /** 当前步骤数据 */
  current: T | null
  index: number
  total: number
  /** 0-100 进度百分比 */
  progress: number
  playState: PlayState
  isPlaying: boolean
  isFinished: boolean
  /** 单步模式（intervalMs <= 0）：播放按钮每点一次前进一格 */
  isStepMode: boolean
  canPrev: boolean
  canNext: boolean
  play: () => void
  pause: () => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (index: number) => void
  reset: () => void
}

/**
 * 通用步骤播放器：把一串步骤按固定间隔回放。
 * 与具体可视化内容解耦，任何「可分解为步骤」的算法演示都能复用。
 * 步骤数组换新（换算法/换数据）时自动复位，避免下标越界或残留播放状态。
 */
export function useStepPlayer<T>(steps: T[], intervalMs: number): StepPlayer<T> {
  const total = steps.length
  const lastIndex = Math.max(0, total - 1)
  const isStepMode = intervalMs <= 0

  const [index, setIndex] = useState(0)
  const [playState, setPlayState] = useState<PlayState>('idle')

  // 步骤集合换新时复位
  useEffect(() => {
    setIndex(0)
    setPlayState('idle')
  }, [steps])

  const clamp = useCallback((i: number) => Math.max(0, Math.min(i, lastIndex)), [lastIndex])

  // 自动推进：单一 setInterval 驱动，不再依赖闭包里的可变值
  useEffect(() => {
    if (playState !== 'playing' || isStepMode || total <= 1) return
    const timer = window.setInterval(() => {
      setIndex((i) => Math.min(i + 1, lastIndex))
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [playState, isStepMode, intervalMs, total, lastIndex])

  // 播到末尾自动收敛为 finished，下一轮播放即从头重播
  useEffect(() => {
    if (playState === 'playing' && index >= lastIndex) setPlayState('finished')
  }, [playState, index, lastIndex])

  const play = useCallback(() => {
    if (total <= 1) {
      setPlayState('finished')
      return
    }
    if (isStepMode) {
      setIndex((i) => (i >= lastIndex ? 0 : Math.min(i + 1, lastIndex)))
      setPlayState('paused')
      return
    }
    setIndex((i) => (i >= lastIndex ? 0 : i))
    setPlayState('playing')
  }, [total, isStepMode, lastIndex])

  const pause = useCallback(() => {
    setPlayState((s) => (s === 'playing' ? 'paused' : s))
  }, [])

  const toggle = useCallback(() => {
    if (playState === 'playing') pause()
    else play()
  }, [playState, pause, play])

  const next = useCallback(() => {
    setIndex((i) => clamp(i + 1))
    setPlayState('paused')
  }, [clamp])

  const prev = useCallback(() => {
    setIndex((i) => clamp(i - 1))
    setPlayState('paused')
  }, [clamp])

  const seek = useCallback(
    (i: number) => {
      setIndex(clamp(i))
      setPlayState('paused')
    },
    [clamp],
  )

  const reset = useCallback(() => {
    setIndex(0)
    setPlayState('idle')
  }, [])

  return {
    current: steps[index] ?? null,
    index,
    total,
    progress: lastIndex > 0 ? Math.round((index / lastIndex) * 100) : 0,
    playState,
    isPlaying: playState === 'playing',
    isFinished: playState === 'finished',
    isStepMode,
    canPrev: index > 0,
    canNext: index < lastIndex,
    play,
    pause,
    toggle,
    next,
    prev,
    seek,
    reset,
  }
}
