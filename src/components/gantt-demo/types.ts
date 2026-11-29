export type DayIndex = number;

export interface Lane {
  id: string;
  title: string;
  collapsed: boolean;
  locked: boolean;
  color: string;
}

export interface Task {
  id: string;
  laneId: string;
  title: string;
  /** 半开区间 [startDay, endDay) */
  startDay: DayIndex;
  endDay: DayIndex;
  progress: number;
  deps: string[];
  /** 由 lane.ts 分配，调用方不要手填 */
  slot?: number;
}
