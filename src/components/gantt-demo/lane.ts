import type {Task} from './types';

interface SlotInput {
  id: string;
  startDay: number;
  endDay: number;
}

/**
 * 给同一分组泳道内的任务分配行位。
 * compact 为 false 时一行一个任务；为 true 时用 first-fit 复用行位。
 */
export function assignSlots<T extends SlotInput>(
  tasks: readonly T[],
  compact = false,
): Array<T & {slot: number}> {
  const sorted = [...tasks].sort(
    (a, b) =>
      a.startDay - b.startDay ||
      b.endDay - a.endDay ||
      a.id.localeCompare(b.id),
  );

  if (!compact) {
    return sorted.map((task, slot) => ({...task, slot}));
  }

  const slotEnds: number[] = [];

  return sorted.map((task) => {
    // 半开区间：结束日不占用，end <= start 就能复用
    const reusable = slotEnds.findIndex((end) => end <= task.startDay);
    const slot = reusable === -1 ? slotEnds.length : reusable;
    slotEnds[slot] = task.endDay;
    return {...task, slot};
  });
}

export function assignLaneSlots(
  tasks: readonly Task[],
  compact = false,
): Task[] {
  const byLane = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = byLane.get(task.laneId) ?? [];
    list.push(task);
    byLane.set(task.laneId, list);
  }
  return [...byLane.values()].flatMap((list) => assignSlots(list, compact));
}
