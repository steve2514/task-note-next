import type { Task } from './types.ts';

export type Filter = 'all' | 'pending' | 'done';

// A due date is a calendar day, consistently interpreted in Korea time.
export function koreaDate(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function deadline(task: Pick<Task, 'due_date' | 'is_completed'>, today: string) {
  if (task.is_completed) return { kind: 'done', label: '완료' };
  if (!today) return { kind: 'upcoming', label: '진행 중' };
  const days = Math.round((Date.parse(task.due_date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
  if (days < 0) return { kind: 'overdue', label: `기한 초과 ${-days}일` };
  if (days === 0) return { kind: 'today', label: '오늘 마감' };
  if (days <= 3) return { kind: 'soon', label: `마감 임박 D-${days}` };
  return { kind: 'upcoming', label: `예정 D-${days}` };
}

export function visibleTasks(tasks: Task[], filter: Filter, query: string) {
  const needle = query.trim().normalize('NFC').toLocaleLowerCase('ko-KR');
  return tasks.filter(task =>
    (filter === 'all' || (filter === 'done' ? task.is_completed : !task.is_completed)) &&
    (!needle || [task.title, task.course].some(value => value.normalize('NFC').toLocaleLowerCase('ko-KR').includes(needle)))
  ).sort((a, b) => a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}
