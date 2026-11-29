import {useCallback, useState} from 'react';
import Gantt from './Gantt';
import {ymdToDay} from './scale';
import type {Lane, Task} from './types';

const day = (date: number) => ymdToDay(2026, 0, date);

const initialLanes: Lane[] = [
  {id: 'design', title: '设计组', collapsed: false, locked: false, color: '#6366f1'},
  {id: 'dev', title: '研发组', collapsed: false, locked: false, color: '#0ea5e9'},
  {id: 'qa', title: '测试组', collapsed: true, locked: false, color: '#10b981'},
];

const initialTasks: Task[] = [
  {id: 't1', laneId: 'design', title: '首页改版', startDay: day(2), endDay: day(8), progress: 0.7, deps: []},
  {id: 't2', laneId: 'design', title: '图标规范', startDay: day(7), endDay: day(12), progress: 0.35, deps: ['t1']},
  {id: 't3', laneId: 'design', title: '组件走查', startDay: day(14), endDay: day(18), progress: 0.1, deps: []},
  {id: 't4', laneId: 'dev', title: '列表接口', startDay: day(5), endDay: day(16), progress: 0.55, deps: ['t1']},
  {id: 't5', laneId: 'dev', title: '导出接口', startDay: day(14), endDay: day(22), progress: 0.2, deps: ['t4']},
  {id: 't6', laneId: 'dev', title: '权限改造', startDay: day(20), endDay: day(27), progress: 0, deps: []},
  {id: 't7', laneId: 'qa', title: '回归用例', startDay: day(9), endDay: day(20), progress: 0.3, deps: ['t4']},
  {id: 't8', laneId: 'qa', title: '性能压测', startDay: day(22), endDay: day(29), progress: 0, deps: ['t5']},
];

export default function GanttDemo() {
  const [lanes, setLanes] = useState<Lane[]>(initialLanes);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);

  const handleMove = useCallback(
    (
      taskId: string,
      next: {laneId: string; startDay: number; endDay: number},
    ) => {
      setTasks((current) =>
        current.map((task) =>
          task.id === taskId ? {...task, ...next} : task,
        ),
      );
      // 拖进折叠的泳道时自动展开，避免任务"消失"
      setLanes((current) =>
        current.map((lane) =>
          lane.id === next.laneId && lane.collapsed
            ? {...lane, collapsed: false}
            : lane,
        ),
      );
    },
    [],
  );

  const handleToggle = useCallback((laneId: string) => {
    setLanes((current) =>
      current.map((lane) =>
        lane.id === laneId ? {...lane, collapsed: !lane.collapsed} : lane,
      ),
    );
  }, []);

  return (
    <div>
      <Gantt
        lanes={lanes}
        tasks={tasks}
        today={day(16)}
        onTaskMove={handleMove}
        onLaneToggle={handleToggle}
      />
      <p
        style={{
          fontSize: 13,
          color: '#64748b',
          margin: '8px 0 0',
        }}
      >
        演示把今天固定在 1 月 16 日。拖动任务条改日期，上下拖动换泳道，点泳道头折叠。
      </p>
    </div>
  );
}
