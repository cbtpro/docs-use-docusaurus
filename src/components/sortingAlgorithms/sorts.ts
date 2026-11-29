// TypeScript 版排序算法实现
// 与 Java 版保持一一对应关系

export type SortFn = (nums: number[]) => number[]

/** 冒泡排序：相邻元素两两比较，大的往后移，每轮把最大的"冒泡"到末尾 */
export function bubbleSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  const n = arr.length
  for (let i = 0; i < n - 1; i++) {
    let swapped = false
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swapped = true
      }
    }
    if (!swapped) break
  }
  return arr
}

/** 插入排序：从第二个元素开始，往前找合适位置插入，前面始终保持有序 */
export function insertionSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  for (let i = 0; i < arr.length - 1; i++) {
    const curr = arr[i + 1]
    let preIndex = i
    while (preIndex >= 0 && curr < arr[preIndex]) {
      arr[preIndex + 1] = arr[preIndex]
      preIndex--
    }
    arr[preIndex + 1] = curr
  }
  return arr
}

/** 选择排序：每轮找最小的元素，和当前位置交换 */
export function selectionSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  for (let i = 0; i < arr.length; i++) {
    let minIndex = i
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[j] < arr[minIndex]) minIndex = j
    }
    ;[arr[i], arr[minIndex]] = [arr[minIndex], arr[i]]
  }
  return arr
}

/** 快速排序：选一个基准值，把数组分成小于基准和大于基准两部分，递归排序 */
export function quickSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  sortRange(arr, 0, arr.length - 1)
  return arr
}

function sortRange(arr: number[], left: number, right: number): void {
  if (left >= right) return
  const pivot = partition(arr, left, right)
  sortRange(arr, left, pivot - 1)
  sortRange(arr, pivot + 1, right)
}

function partition(arr: number[], left: number, right: number): number {
  const pivot = arr[left]
  let i = left
  let j = right
  while (i < j) {
    while (i < j && arr[j] >= pivot) j--
    while (i < j && arr[i] <= pivot) i++
    if (i < j) {
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
  }
  arr[left] = arr[i]
  arr[i] = pivot
  return i
}

/** 归并排序：分治法，把数组拆成两半分别排序，再合并 */
export function mergeSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  mergeSortRange(arr, 0, arr.length - 1)
  return arr
}

function mergeSortRange(arr: number[], left: number, right: number): void {
  if (left >= right) return
  const mid = (left + right) >> 1
  mergeSortRange(arr, left, mid)
  mergeSortRange(arr, mid + 1, right)
  merge(arr, left, mid, right)
}

function merge(arr: number[], left: number, mid: number, right: number): void {
  const temp = new Array(right - left + 1)
  let i = left
  let j = mid + 1
  let k = 0
  while (i <= mid && j <= right) {
    temp[k++] = arr[i] <= arr[j] ? arr[i++] : arr[j++]
  }
  while (i <= mid) temp[k++] = arr[i++]
  while (j <= right) temp[k++] = arr[j++]
  for (let m = 0; m < temp.length; m++) {
    arr[left + m] = temp[m]
  }
}

/** 堆排序：构建大顶堆，每次把堆顶最大值换到末尾，重新调整堆 */
export function heapSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  const n = arr.length
  // 构建大顶堆
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(arr, n, i)
  }
  // 一个个从堆顶取出
  for (let i = n - 1; i > 0; i--) {
    ;[arr[0], arr[i]] = [arr[i], arr[0]]
    heapify(arr, i, 0)
  }
  return arr
}

function heapify(arr: number[], n: number, i: number): void {
  let largest = i
  const left = 2 * i + 1
  const right = 2 * i + 2
  if (left < n && arr[left] > arr[largest]) largest = left
  if (right < n && arr[right] > arr[largest]) largest = right
  if (largest !== i) {
    ;[arr[i], arr[largest]] = [arr[largest], arr[i]]
    heapify(arr, n, largest)
  }
}

/** 桶排序：把元素分到不同桶里，桶内各自排序，再按顺序合并 */
export function bucketSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  let max = Number.MIN_SAFE_INTEGER
  let min = Number.MAX_SAFE_INTEGER
  for (const num of arr) {
    min = Math.min(min, num)
    max = Math.max(max, num)
  }
  const bucketCount = Math.floor((max - min) / arr.length) + 1
  const buckets: number[][] = Array.from({ length: bucketCount }, () => [])
  for (const num of arr) {
    const index = Math.floor((num - min) / arr.length)
    buckets[index].push(num)
  }
  let k = 0
  for (const bucket of buckets) {
    if (bucket.length === 0) continue
    const sorted = insertionSort(bucket)
    for (const num of sorted) arr[k++] = num
  }
  return arr
}

/** 希尔排序（缩小增量排序）：分组插入排序，gap 从大到小逐步缩小到 1 */
export function shellSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  const arr = nums.slice()
  const n = arr.length
  // gap 序列：Knuth 序列 h = 3h+1 的反向。常用序列还有 n/2 每次减半
  let gap = 1
  while (gap < n / 3) gap = gap * 3 + 1
  for (; gap >= 1; gap = Math.floor(gap / 3)) {
    // 对每个 gap 做插入排序
    for (let i = gap; i < n; i++) {
      const temp = arr[i]
      let j = i
      while (j >= gap && temp < arr[j - gap]) {
        arr[j] = arr[j - gap]
        j -= gap
      }
      arr[j] = temp
    }
  }
  return arr
}

/** 计数排序：非比较排序，适合整数且范围可控。时间 O(n+k)，空间 O(k) */
export function countingSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  // 计数排序本质是稳定排序，必须新建结果数组避免修改原数组
  const arr = nums.slice()
  let max = arr[0]
  let min = arr[0]
  for (const num of arr) {
    if (num > max) max = num
    if (num < min) min = num
  }
  const range = max - min + 1
  if (range > 1_000_000) {
    // 范围过大时退化为插入排序，避免分配巨型数组
    return insertionSort(arr)
  }
  const counts = new Array<number>(range).fill(0)
  for (const num of arr) counts[num - min]++
  // 累加计数：counts[i] 表示小于等于 min+i 的元素个数
  for (let i = 1; i < counts.length; i++) {
    counts[i] += counts[i - 1]
  }
  // 从后向前遍历保证稳定性
  const result = new Array<number>(arr.length)
  for (let i = arr.length - 1; i >= 0; i--) {
    const pos = counts[arr[i] - min] - 1
    result[pos] = arr[i]
    counts[arr[i] - min]--
  }
  return result
}

/** 基数排序（LSD）：按个位、十位、百位...依次做稳定排序。时间 O(d*(n+k)) */
export function radixSort(nums: number[]): number[] {
  if (!nums || nums.length < 2) return nums.slice()
  // 只处理非负数；如有负数可按正负分组后分别排序再合并
  const arr = nums.filter((n) => n >= 0).slice()
  if (arr.length === 0) return arr
  let max = arr[0]
  for (const num of arr) if (num > max) max = num
  // 对每一位做稳定计数排序
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
    const counts = new Array<number>(10).fill(0)
    const output = new Array<number>(arr.length)
    for (const num of arr) counts[Math.floor(num / exp) % 10]++
    for (let i = 1; i < 10; i++) counts[i] += counts[i - 1]
    for (let i = arr.length - 1; i >= 0; i--) {
      const digit = Math.floor(arr[i] / exp) % 10
      const pos = counts[digit] - 1
      output[pos] = arr[i]
      counts[digit]--
    }
    for (let i = 0; i < arr.length; i++) arr[i] = output[i]
  }
  return arr
}
