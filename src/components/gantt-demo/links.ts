import type {Rect} from './layout';

/**
 * 三次贝塞尔：起点在前置任务右侧中点，终点在后置任务左侧中点。
 * 控制点水平外扩，回退依赖会自然绕出一个弧，不会贴着任务条走直角。
 */
export function linkPath(from: Rect, to: Rect): string {
  const x1 = from.x + from.w;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y + to.h / 2;

  const curve = Math.max(Math.abs(x2 - x1) * 0.5, 24);
  return `M${x1} ${y1} C${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`;
}
