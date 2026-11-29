// 排序步骤追踪：用于可视化回放
export interface SortStep {
  array: number[]
  /** 与 array 平行的元素身份 id：交换时同步交换，渲染层据此用位移动画而非高度突变 */
  ids: number[]
  comparing: number[] // 当前正在比较的索引
  swapped: boolean
  /** 即将交换的两个索引；本步骤数组尚未交换，用于渲染交换弧线与闪烁提示 */
  pendingSwap?: [number, number]
  sortedUpTo: number // 尾部已排好序的元素个数
  sortedPrefix?: number // 头部已排好序的元素个数（插入/选择等前序有序算法使用）
  sortedIndices?: number[] // 离散的已就位位置（快排 pivot 归位、归并最终合并等场景）
}

export interface SortStats {
  comparisons: number
  swaps: number
  timeMs: number
}

// 冒泡排序步骤追踪
export function bubbleSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: arr.length })

  for (let i = 0; i < arr.length - 1; i++) {
    let swapped = false
    for (let j = 0; j < arr.length - i - 1; j++) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j, j + 1], swapped: false, sortedUpTo: arr.length - i })
      if (arr[j] > arr[j + 1]) {
        steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [j, j + 1], sortedUpTo: arr.length - i })
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        ;[ids[j], ids[j + 1]] = [ids[j + 1], ids[j]]
        swaps++
        swapped = true
        steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j, j + 1], swapped: true, sortedUpTo: arr.length - i })
      }
    }
    if (!swapped) break
  }

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: arr.length })
  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 选择排序步骤追踪
export function selectionSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0 })

  for (let i = 0; i < arr.length; i++) {
    let minIndex = i
    for (let j = i + 1; j < arr.length; j++) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [minIndex, j], swapped: false, sortedUpTo: 0, sortedPrefix: i })
      if (arr[j] < arr[minIndex]) minIndex = j
    }
    if (minIndex !== i) {
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [i, minIndex], sortedUpTo: 0, sortedPrefix: i })
      ;[arr[i], arr[minIndex]] = [arr[minIndex], arr[i]]
      ;[ids[i], ids[minIndex]] = [ids[minIndex], ids[i]]
      swaps++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i, minIndex], swapped: true, sortedUpTo: 0, sortedPrefix: i + 1 })
    } else {
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0, sortedPrefix: i + 1 })
    }
  }

  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 插入排序步骤追踪
// 可视化用相邻交换建模：当前元素一步步向左滑动，与经典"移动 + 插入"实现完全等价，
// 同时保证 ids 始终是全排列（移动式会让被插入元素的 id 暂时消失，破坏滑动动画）
export function insertionSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0, sortedPrefix: 1 })

  for (let i = 1; i < arr.length; i++) {
    let j = i
    while (j > 0) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j - 1, j], swapped: false, sortedUpTo: 0, sortedPrefix: i })
      if (arr[j] < arr[j - 1]) {
        steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [j - 1, j], sortedUpTo: 0, sortedPrefix: i })
        ;[arr[j], arr[j - 1]] = [arr[j - 1], arr[j]]
        ;[ids[j], ids[j - 1]] = [ids[j - 1], ids[j]]
        swaps++
        steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j - 1, j], swapped: true, sortedUpTo: 0, sortedPrefix: i })
        j--
      } else {
        break
      }
    }
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0, sortedPrefix: i + 1 })
  }

  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 快速排序步骤追踪
export function quickSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  // pivot 归位后即确定了最终位置，逐个标绿
  const sortedSet = new Set<number>()

  const push = (step: { comparing: number[]; swapped: boolean; pendingSwap?: [number, number] }) =>
    steps.push({ array: arr.slice(), ids: ids.slice(), sortedUpTo: 0, sortedIndices: [...sortedSet], ...step })

  function sort(left: number, right: number): void {
    if (left >= right) {
      if (left === right) {
        sortedSet.add(left)
        push({ comparing: [], swapped: false })
      }
      return
    }
    const pivot = arr[left]
    let i = left
    let j = right
    while (i < j) {
      while (i < j) {
        comparisons++
        push({ comparing: [j, left], swapped: false })
        if (arr[j] >= pivot) j--
        else break
      }
      while (i < j) {
        comparisons++
        push({ comparing: [i, left], swapped: false })
        if (arr[i] <= pivot) i++
        else break
      }
      if (i < j) {
        push({ comparing: [], swapped: false, pendingSwap: [i, j] })
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
        ;[ids[i], ids[j]] = [ids[j], ids[i]]
        swaps++
        push({ comparing: [i, j], swapped: true })
      }
    }
    // pivot 归位：值上 arr[left] = arr[i]; arr[i] = pivot，等价于交换 left 与 i
    if (left !== i) {
      push({ comparing: [], swapped: false, pendingSwap: [left, i] })
      arr[left] = arr[i]
      arr[i] = pivot
      ;[ids[left], ids[i]] = [ids[i], ids[left]]
      swaps++
      push({ comparing: [left, i], swapped: true })
    }
    sortedSet.add(i)
    push({ comparing: [], swapped: false })
    sort(left, i - 1)
    sort(i + 1, right)
  }

  sort(0, arr.length - 1)
  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 归并排序步骤追踪
export function mergeSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  // 归并的中间结果不是最终位置，只有最后一次合并（覆盖整个数组）时元素才真正就位
  const sortedSet = new Set<number>()

  const push = (step: { comparing: number[]; swapped: boolean }) =>
    steps.push({
      array: arr.slice(),
      ids: ids.slice(),
      sortedUpTo: 0,
      sortedIndices: sortedSet.size > 0 ? [...sortedSet] : undefined,
      ...step,
    })

  function mergeSort(left: number, right: number): void {
    if (left >= right) return
    const mid = (left + right) >> 1
    mergeSort(left, mid)
    mergeSort(mid + 1, right)
    merge(left, mid, right)
  }

  function merge(left: number, mid: number, right: number): void {
    const temp = new Array(right - left + 1)
    const tempIds = new Array(right - left + 1)
    let i = left
    let j = mid + 1
    let k = 0
    while (i <= mid && j <= right) {
      comparisons++
      push({ comparing: [i, j], swapped: false })
      if (arr[i] <= arr[j]) {
        temp[k] = arr[i]
        tempIds[k] = ids[i]
        i++
      } else {
        temp[k] = arr[j]
        tempIds[k] = ids[j]
        j++
      }
      k++
    }
    while (i <= mid) {
      temp[k] = arr[i]
      tempIds[k] = ids[i]
      i++
      k++
    }
    while (j <= right) {
      temp[k] = arr[j]
      tempIds[k] = ids[j]
      j++
      k++
    }
    const isFinalMerge = left === 0 && right === arr.length - 1
    for (let m = 0; m < temp.length; m++) {
      // 归并是覆盖写入而非交换：元素 id 随值一起搬移，渲染层呈现为柱子滑动
      const changed = ids[left + m] !== tempIds[m]
      if (changed) swaps++
      arr[left + m] = temp[m]
      ids[left + m] = tempIds[m]
      if (isFinalMerge) sortedSet.add(left + m)
      push({ comparing: [left + m], swapped: changed })
    }
  }

  mergeSort(0, arr.length - 1)
  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 堆排序步骤追踪
export function heapSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()

  function heapify(n: number, i: number): void {
    let largest = i
    const left = 2 * i + 1
    const right = 2 * i + 2
    if (left < n) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [largest, left], swapped: false, sortedUpTo: 0 })
      if (arr[left] > arr[largest]) largest = left
    }
    if (right < n) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [largest, right], swapped: false, sortedUpTo: 0 })
      if (arr[right] > arr[largest]) largest = right
    }
    if (largest !== i) {
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [i, largest], sortedUpTo: 0 })
      ;[arr[i], arr[largest]] = [arr[largest], arr[i]]
      ;[ids[i], ids[largest]] = [ids[largest], ids[i]]
      swaps++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i, largest], swapped: true, sortedUpTo: 0 })
      heapify(n, largest)
    }
  }

  const n = arr.length
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(n, i)
  }
  for (let i = n - 1; i > 0; i--) {
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [0, i], sortedUpTo: n - i })
    ;[arr[0], arr[i]] = [arr[i], arr[0]]
    ;[ids[0], ids[i]] = [ids[i], ids[0]]
    swaps++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [0, i], swapped: true, sortedUpTo: n - i })
    heapify(i, 0)
  }

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: n })
  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 希尔排序步骤追踪
// 可视化用跨 gap 的相邻交换建模，与经典"移动 + 插入"实现完全等价，
// 同时保证 ids 始终是全排列（移动式会让被插入元素的 id 暂时消失，破坏滑动动画）
export function shellSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  const n = arr.length

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0 })

  let gap = 1
  while (gap < n / 3) gap = gap * 3 + 1
  for (; gap >= 1; gap = Math.floor(gap / 3)) {
    for (let i = gap; i < n; i++) {
      let j = i
      while (j >= gap) {
        comparisons++
        steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j - gap, j], swapped: false, sortedUpTo: 0 })
        if (arr[j] < arr[j - gap]) {
          steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, pendingSwap: [j - gap, j], sortedUpTo: 0 })
          ;[arr[j], arr[j - gap]] = [arr[j - gap], arr[j]]
          ;[ids[j], ids[j - gap]] = [ids[j - gap], ids[j]]
          swaps++
          steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [j - gap, j], swapped: true, sortedUpTo: 0 })
          j -= gap
        } else {
          break
        }
      }
    }
  }

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0, sortedPrefix: n })
  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 桶排序步骤追踪
// 不比较元素大小，先按值域把元素分到各桶，桶内用插入排序整理，再按桶顺序写回
export function bucketSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  const n = arr.length
  const sortedSet = new Set<number>()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0 })
  if (n < 2) return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }

  let min = arr[0]
  let max = arr[0]
  for (let i = 1; i < n; i++) {
    comparisons++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
    if (arr[i] < min) min = arr[i]
    if (arr[i] > max) max = arr[i]
  }

  const bucketCount = Math.floor((max - min) / n) + 1
  const buckets: { value: number; id: number }[][] = Array.from({ length: bucketCount }, () => [])
  // 桶内保存 value + id 对：id 让写回时柱子能带着自己的高度滑动
  for (let i = 0; i < n; i++) {
    comparisons++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
    buckets[Math.floor((arr[i] - min) / n)].push({ value: arr[i], id: ids[i] })
  }

  let k = 0
  for (const bucket of buckets) {
    // 桶内插入排序（稳定），只调整 pair 顺序，不写入原数组
    for (let i = 1; i < bucket.length; i++) {
      const curr = bucket[i]
      let j = i - 1
      while (j >= 0) {
        comparisons++
        if (bucket[j].value > curr.value) {
          bucket[j + 1] = bucket[j]
          j--
        } else {
          break
        }
      }
      bucket[j + 1] = curr
    }
    // 按桶顺序写回：每写一个位置，该位置即确定最终值
    for (const item of bucket) {
      const changed = ids[k] !== item.id
      if (changed) swaps++
      arr[k] = item.value
      ids[k] = item.id
      sortedSet.add(k)
      steps.push({
        array: arr.slice(),
        ids: ids.slice(),
        comparing: [k],
        swapped: changed,
        sortedUpTo: 0,
        sortedIndices: [...sortedSet],
      })
      k++
    }
  }

  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 计数排序步骤追踪
// 非比较排序：统计每个值出现的次数，再按值从小到大依次写回；同值按原始先后顺序写回，因此稳定
export function countingSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  const n = arr.length
  const sortedSet = new Set<number>()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0 })
  if (n < 2) return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }

  let min = arr[0]
  let max = arr[0]
  for (let i = 1; i < n; i++) {
    comparisons++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
    if (arr[i] < min) min = arr[i]
    if (arr[i] > max) max = arr[i]
  }

  const range = max - min + 1
  // 每个值一个桶，桶内按原数组顺序保存 id，写回时自然保持相同值的相对顺序
  const buckets: number[][] = Array.from({ length: range }, () => [])
  for (let i = 0; i < n; i++) {
    comparisons++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
    buckets[arr[i] - min].push(ids[i])
  }

  let k = 0
  for (let v = 0; v < range; v++) {
    for (const id of buckets[v]) {
      const changed = ids[k] !== id
      if (changed) swaps++
      arr[k] = v + min
      ids[k] = id
      sortedSet.add(k)
      steps.push({
        array: arr.slice(),
        ids: ids.slice(),
        comparing: [k],
        swapped: changed,
        sortedUpTo: 0,
        sortedIndices: [...sortedSet],
      })
      k++
    }
  }

  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

// 基数排序步骤追踪
// LSD：从低位到高位，每一轮按当前位做一次稳定分配-收集；值统一减去最小值以支持负数
export function radixSortSteps(input: number[]): { steps: SortStep[]; stats: SortStats } {
  const arr = input.slice()
  const ids = arr.map((_, i) => i)
  const steps: SortStep[] = []
  let comparisons = 0
  let swaps = 0
  const start = performance.now()
  const n = arr.length
  const sortedSet = new Set<number>()

  steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [], swapped: false, sortedUpTo: 0 })
  if (n < 2) return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }

  let min = arr[0]
  let maxKey = 0
  for (let i = 0; i < n; i++) {
    comparisons++
    steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
    if (arr[i] < min) min = arr[i]
  }
  for (let i = 0; i < n; i++) maxKey = Math.max(maxKey, arr[i] - min)

  for (let exp = 1; Math.floor(maxKey / exp) > 0; exp *= 10) {
    // 最后一位收集完成后所有元素才真正就位，中途的轮次不能标绿
    const isLastPass = Math.floor(maxKey / (exp * 10)) === 0
    const buckets: { value: number; id: number }[][] = Array.from({ length: 10 }, () => [])

    for (let i = 0; i < n; i++) {
      comparisons++
      steps.push({ array: arr.slice(), ids: ids.slice(), comparing: [i], swapped: false, sortedUpTo: 0 })
      const digit = Math.floor((arr[i] - min) / exp) % 10
      buckets[digit].push({ value: arr[i], id: ids[i] })
    }

    let k = 0
    for (const bucket of buckets) {
      for (const item of bucket) {
        const changed = ids[k] !== item.id
        if (changed) swaps++
        arr[k] = item.value
        ids[k] = item.id
        if (isLastPass) sortedSet.add(k)
        steps.push({
          array: arr.slice(),
          ids: ids.slice(),
          comparing: [k],
          swapped: changed,
          sortedUpTo: 0,
          sortedIndices: isLastPass ? [...sortedSet] : undefined,
        })
        k++
      }
    }
  }

  return { steps, stats: { comparisons, swaps, timeMs: performance.now() - start } }
}

export type AlgorithmKey =
  | 'bubble'
  | 'insertion'
  | 'selection'
  | 'quick'
  | 'merge'
  | 'heap'
  | 'shell'
  | 'bucket'
  | 'counting'
  | 'radix'

export interface AlgorithmMeta {
  key: AlgorithmKey
  name: string
  timeComplexity: string
  spaceComplexity: string
  stable: boolean
}

export const ALGORITHMS: AlgorithmMeta[] = [
  { key: 'bubble', name: '冒泡排序', timeComplexity: 'O(n²)', spaceComplexity: 'O(1)', stable: true },
  { key: 'insertion', name: '插入排序', timeComplexity: 'O(n²)', spaceComplexity: 'O(1)', stable: true },
  { key: 'selection', name: '选择排序', timeComplexity: 'O(n²)', spaceComplexity: 'O(1)', stable: false },
  { key: 'shell', name: '希尔排序', timeComplexity: 'O(n^1.3)', spaceComplexity: 'O(1)', stable: false },
  { key: 'quick', name: '快速排序', timeComplexity: 'O(n log n)', spaceComplexity: 'O(log n)', stable: false },
  { key: 'merge', name: '归并排序', timeComplexity: 'O(n log n)', spaceComplexity: 'O(n)', stable: true },
  { key: 'heap', name: '堆排序', timeComplexity: 'O(n log n)', spaceComplexity: 'O(1)', stable: false },
  { key: 'bucket', name: '桶排序', timeComplexity: 'O(n + k)', spaceComplexity: 'O(n + k)', stable: true },
  { key: 'counting', name: '计数排序', timeComplexity: 'O(n + k)', spaceComplexity: 'O(k)', stable: true },
  { key: 'radix', name: '基数排序', timeComplexity: 'O(d·(n + k))', spaceComplexity: 'O(n + k)', stable: true },
]

export const STEP_TRACKERS: Record<AlgorithmKey, typeof bubbleSortSteps> = {
  bubble: bubbleSortSteps,
  insertion: insertionSortSteps,
  selection: selectionSortSteps,
  quick: quickSortSteps,
  merge: mergeSortSteps,
  heap: heapSortSteps,
  shell: shellSortSteps,
  bucket: bucketSortSteps,
  counting: countingSortSteps,
  radix: radixSortSteps,
}
