import type {Lane, Task} from './types';

export const LANE_GAP = 6;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RowBase {
  y: number;
  height: number;
}

export type Row =
  | (RowBase & {kind: 'lane'; lane: Lane})
  | (RowBase & {kind: 'slot'; lane: Lane; slot: number; tasks: Task[]});

export interface Layout {
  rows: Row[];
  totalHeight: number;
  rowByTask: Map<string, Row>;
  laneRanges: Map<string, {top: number; bottom: number}>;
}

export function buildLayout(
  lanes: Lane[],
  tasks: Task[],
  rowHeight: number,
  laneHeaderHeight: number,
): Layout {
  const byLane = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = byLane.get(task.laneId) ?? [];
    list.push(task);
    byLane.set(task.laneId, list);
  }

  const rows: Row[] = [];
  const rowByTask = new Map<string, Row>();
  const laneRanges = new Map<string, {top: number; bottom: number}>();
  let y = 0;

  for (const lane of lanes) {
    const top = y;
    rows.push({kind: 'lane', lane, y, height: laneHeaderHeight});
    y += laneHeaderHeight;

    if (!lane.collapsed) {
      const laneTasks = byLane.get(lane.id) ?? [];
      const slotCount = laneTasks.reduce(
        (max, task) => Math.max(max, (task.slot ?? 0) + 1),
        0,
      );

      for (let slot = 0; slot < slotCount; slot++) {
        const tasksInSlot = laneTasks
          .filter((task) => task.slot === slot)
          .sort((a, b) => a.startDay - b.startDay);

        const row: Row = {
          kind: 'slot',
          lane,
          slot,
          tasks: tasksInSlot,
          y,
          height: rowHeight,
        };
        rows.push(row);
        for (const task of tasksInSlot) {
          rowByTask.set(task.id, row);
        }
        y += rowHeight;
      }
    }

    y += LANE_GAP;
    laneRanges.set(lane.id, {top, bottom: y});
  }

  return {rows, totalHeight: y, rowByTask, laneRanges};
}

export function findRowAt(rows: Row[], y: number): number {
  if (rows.length === 0) return -1;
  let lo = 0;
  let hi = rows.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (rows[mid].y <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
