import {useMemo, useRef, useState} from 'react';
import type {PointerEvent} from 'react';
import styles from './Gantt.module.css';
import type {Lane, Task} from './types';
import {assignLaneSlots} from './lane';
import {buildLayout, findRowAt} from './layout';
import type {Rect} from './layout';
import {buildTicks, dayToX, monthStart, nextMonthStart, ZOOM_PX} from './scale';
import type {Zoom} from './scale';
import {linkPath} from './links';

const LANE_HEADER_H = 34;
const ROW_H = 30;
const BAR_H = 18;
const HEADER_H = 32;

export interface GanttProps {
  lanes: Lane[];
  tasks: Task[];
  today?: number;
  leftWidth?: number;
  compact?: boolean;
  onTaskMove?: (
    taskId: string,
    next: {laneId: string; startDay: number; endDay: number},
  ) => void;
  onLaneToggle?: (laneId: string) => void;
}

interface DragState {
  taskId: string;
  startX: number;
  startY: number;
  deltaDays: number;
  targetLaneId: string;
  moved: boolean;
}

export default function Gantt({
  lanes,
  tasks,
  today,
  leftWidth = 190,
  compact = false,
  onTaskMove,
  onLaneToggle,
}: GanttProps) {
  const [zoom, setZoom] = useState<Zoom>('week');
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const pxPerDay = ZOOM_PX[zoom];

  const tasksWithSlots = useMemo(
    () => assignLaneSlots(tasks, compact),
    [tasks, compact],
  );
  const layout = useMemo(
    () => buildLayout(lanes, tasksWithSlots, ROW_H, LANE_HEADER_H),
    [lanes, tasksWithSlots],
  );

  const range = useMemo(() => {
    if (tasks.length === 0) {
      return {origin: 0, days: 31};
    }
    const starts = tasks.map((task) => task.startDay);
    const ends = tasks.map((task) => task.endDay);
    const origin = monthStart(Math.min(...starts));
    const end = nextMonthStart(Math.max(...ends) - 1);
    return {origin, days: Math.max(end - origin, 1)};
  }, [tasks]);

  const timelineScale = {originDay: range.origin, pxPerDay};
  const ticks = useMemo(
    () => buildTicks(zoom, timelineScale, range.origin, range.days),
    // timelineScale 由 origin 和 pxPerDay 决定，这里只依赖原始值
    [zoom, range.origin, range.days, pxPerDay],
  );
  const timelineWidth = range.days * pxPerDay;

  const countByLane = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks) {
      map.set(task.laneId, (map.get(task.laneId) ?? 0) + 1);
    }
    return map;
  }, [tasks]);

  const laneById = useMemo(
    () => new Map(lanes.map((lane) => [lane.id, lane])),
    [lanes],
  );

  const todayX =
    today != null && today >= range.origin && today < range.origin + range.days
      ? dayToX(timelineScale, today)
      : null;

  function rectFor(task: Task): Rect | null {
    const row = layout.rowByTask.get(task.id);
    if (!row) {
      const laneRange = layout.laneRanges.get(task.laneId);
      if (!laneRange) return null;
      return {x: 0, y: laneRange.top, w: 8, h: LANE_HEADER_H};
    }
    const delta = drag?.taskId === task.id ? drag.deltaDays : 0;
    return {
      x: dayToX(timelineScale, task.startDay + delta),
      y: row.y + (row.height - BAR_H) / 2,
      w: Math.max((task.endDay - task.startDay) * pxPerDay, 6),
      h: BAR_H,
    };
  }

  const links: Array<{key: string; d: string; cross: boolean}> = [];
  const byId = new Map(tasks.map((task) => [task.id, task]));
  for (const task of tasks) {
    for (const depId of task.deps) {
      const from = byId.get(depId);
      if (!from) continue;
      const fromRect = rectFor(from);
      const toRect = rectFor(task);
      if (!fromRect || !toRect) continue;
      links.push({
        key: `${depId}->${task.id}`,
        d: linkPath(fromRect, toRect),
        cross: from.laneId !== task.laneId,
      });
    }
  }

  function beginDrag(event: PointerEvent<HTMLDivElement>, task: Task) {
    if (laneById.get(task.laneId)?.locked || !onTaskMove) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const next: DragState = {
      taskId: task.id,
      startX: event.clientX,
      startY: event.clientY,
      deltaDays: 0,
      targetLaneId: task.laneId,
      moved: false,
    };
    dragRef.current = next;
    setDrag(next);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = dragRef.current;
    if (!current || !bodyRef.current) return;

    const deltaDays = Math.round((event.clientX - current.startX) / pxPerDay);
    const bodyRect = bodyRef.current.getBoundingClientRect();
    const rowIndex = findRowAt(layout.rows, event.clientY - bodyRect.top);
    const row = layout.rows[rowIndex];
    const targetLaneId = row?.lane.id ?? current.targetLaneId;
    const moved =
      current.moved ||
      Math.abs(event.clientX - current.startX) > 3 ||
      Math.abs(event.clientY - current.startY) > 3;

    const next = {...current, deltaDays, targetLaneId, moved};
    dragRef.current = next;
    setDrag(next);
  }

  function endDrag() {
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!current || !current.moved) return;

    const task = tasks.find((item) => item.id === current.taskId);
    if (!task) return;
    onTaskMove?.(task.id, {
      laneId: current.targetLaneId,
      startDay: task.startDay + current.deltaDays,
      endDay: task.endDay + current.deltaDays,
    });
  }

  return (
    <div className={styles.gantt}>
      <div className={styles.toolbar}>
        <div className={styles.zooms}>
          {(['day', 'week', 'month'] as Zoom[]).map((level) => (
            <button
              key={level}
              type="button"
              className={zoom === level ? styles.active : undefined}
              onClick={() => setZoom(level)}
            >
              {level === 'day' ? '日' : level === 'week' ? '周' : '月'}
            </button>
          ))}
        </div>
        <span className={styles.hint}>拖动任务条改期，拖到别的泳道改归属</span>
      </div>

      <div className={styles.scroller}>
        <div className={styles.canvas} style={{width: leftWidth + timelineWidth}}>
          <div className={styles.left} style={{width: leftWidth}}>
            <div className={styles.corner} style={{height: HEADER_H}}>
              任务
            </div>
            <div className={styles.leftBody} style={{height: layout.totalHeight}}>
              {layout.rows.map((row) => {
                if (row.kind === 'lane') {
                  return (
                    <button
                      key={row.lane.id}
                      type="button"
                      className={styles.laneCell}
                      style={{top: row.y, height: row.height}}
                      onClick={() => onLaneToggle?.(row.lane.id)}
                      aria-expanded={!row.lane.collapsed}
                    >
                      <span className={styles.chevron}>
                        {row.lane.collapsed ? '▸' : '▾'}
                      </span>
                      <span className={styles.laneTitle}>{row.lane.title}</span>
                      <span className={styles.laneCount}>
                        {row.lane.collapsed
                          ? '已折叠'
                          : `${countByLane.get(row.lane.id) ?? 0} 项`}
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={`${row.lane.id}-${row.slot}`}
                    className={styles.taskCell}
                    style={{top: row.y, height: row.height}}
                  >
                    <span
                      className={styles.dot}
                      style={{background: row.lane.color}}
                    />
                    <span className={styles.taskTitle}>
                      {row.tasks.map((task) => task.title).join(' / ')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.timeline} style={{width: timelineWidth}}>
            <div className={styles.header} style={{height: HEADER_H}}>
              {ticks.map((tick) => (
                <div
                  key={`${tick.day}-${tick.label}`}
                  className={styles.tick}
                  style={{
                    left: dayToX(timelineScale, tick.day),
                    width: tick.width,
                  }}
                >
                  {tick.label}
                </div>
              ))}
            </div>

            <div
              ref={bodyRef}
              className={styles.body}
              style={{
                height: layout.totalHeight,
                backgroundImage:
                  zoom === 'month'
                    ? undefined
                    : `repeating-linear-gradient(to right, #eef2f7 0 1px, transparent 1px ${pxPerDay * (zoom === 'week' ? 7 : 1)}px)`,
              }}
            >
              {layout.rows
                .filter((row) => row.kind === 'lane')
                .map((row) => (
                  <div
                    key={`band-${row.lane.id}`}
                    className={
                      drag?.targetLaneId === row.lane.id
                        ? `${styles.laneBand} ${styles.laneBandTarget}`
                        : styles.laneBand
                    }
                    style={{
                      top: row.y,
                      height: row.height,
                      background: `${row.lane.color}14`,
                    }}
                  />
                ))}

              {layout.rows
                .filter((row) => row.kind === 'slot')
                .map((row) => (
                  <div
                    key={`line-${row.lane.id}-${row.slot}`}
                    className={styles.rowLine}
                    style={{top: row.y, height: row.height}}
                  />
                ))}

              <svg
                className={styles.links}
                width={timelineWidth}
                height={layout.totalHeight}
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="gantt-arrow"
                    markerWidth="7"
                    markerHeight="7"
                    refX="6"
                    refY="3.5"
                    orient="auto"
                  >
                    <path d="M0 0 L7 3.5 L0 7 Z" fill="#94a3b8" />
                  </marker>
                  <marker
                    id="gantt-arrow-cross"
                    markerWidth="7"
                    markerHeight="7"
                    refX="6"
                    refY="3.5"
                    orient="auto"
                  >
                    <path d="M0 0 L7 3.5 L0 7 Z" fill="#cbd5e1" />
                  </marker>
                </defs>
                {links.map((link) => (
                  <path
                    key={link.key}
                    d={link.d}
                    className={link.cross ? styles.linkCross : styles.link}
                    markerEnd={
                      link.cross
                        ? 'url(#gantt-arrow-cross)'
                        : 'url(#gantt-arrow)'
                    }
                  />
                ))}
              </svg>

              {tasksWithSlots.map((task) => {
                const row = layout.rowByTask.get(task.id);
                if (!row) return null;
                const lane = laneById.get(task.laneId);
                if (!lane) return null;

                const delta = drag?.taskId === task.id ? drag.deltaDays : 0;
                const width = Math.max(
                  (task.endDay - task.startDay) * pxPerDay,
                  6,
                );
                const dragging = drag?.taskId === task.id;

                return (
                  <div
                    key={task.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${task.title}，${task.startDay} 至 ${task.endDay}`}
                    title={task.title}
                    className={
                      dragging ? `${styles.bar} ${styles.dragging}` : styles.bar
                    }
                    style={{
                      left: dayToX(timelineScale, task.startDay + delta),
                      top: row.y + (row.height - BAR_H) / 2,
                      width,
                      height: BAR_H,
                      background: lane.color,
                    }}
                    onPointerDown={(event) => beginDrag(event, task)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                  >
                    <span
                      className={styles.progress}
                      style={{width: `${Math.round(task.progress * 100)}%`}}
                    />
                    {width > 56 && (
                      <span className={styles.barLabel}>{task.title}</span>
                    )}
                  </div>
                );
              })}

              {todayX != null && (
                <div className={styles.today} style={{left: todayX}}>
                  <span>今日</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
