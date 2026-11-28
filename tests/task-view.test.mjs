import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deadline, koreaDate, visibleTasks } from '../src/lib/task-view.ts';

const task = (id, title, course, due_date, is_completed = false) => ({ id, title, course, due_date, is_completed, description: '검색 대상 아님', created_at: '2026-11-28T00:00:00Z' });
const tasks = [task('b', 'React 보고서', '웹보안', '2026-12-01'), task('a', '실습', '자료구조', '2026-11-27', true), task('c', '보고서 정리', '웹보안', '2026-11-28')];
test('검색은 제목과 과목에 적용하고 공백·영문 대소문자를 정리한다', () => {
  assert.deepEqual(visibleTasks(tasks, 'all', ' REACT ').map(t => t.id), ['b']);
  assert.deepEqual(visibleTasks(tasks, 'all', '웹보안').map(t => t.id), ['c', 'b']);
  assert.equal(visibleTasks(tasks, 'all', '검색 대상 아님').length, 0);
});
test('검색과 완료 필터를 함께 적용하고 전체 집계 원본을 보존한다', () => {
  assert.deepEqual(visibleTasks(tasks, 'done', '자료').map(t => t.id), ['a']);
  assert.equal(visibleTasks(tasks, 'pending', '자료').length, 0);
  assert.deepEqual(visibleTasks(tasks, 'all', '  ').map(t => t.id), ['a', 'c', 'b']);
  assert.deepEqual(tasks.map(t => t.id), ['b', 'a', 'c']);
});
test('한글 정규화와 특수문자를 문자 그대로 검색한다', () => {
  assert.equal(visibleTasks(tasks, 'all', '웹보안'.normalize('NFD')).length, 2);
  assert.equal(visibleTasks(tasks, 'all', '.*').length, 0);
  assert.equal(visibleTasks(tasks, 'all', '<script>').length, 0);
});
test('한국 자정 직전과 직후의 날짜가 바뀐다', () => {
  assert.equal(koreaDate(new Date('2026-11-28T14:59:59Z')), '2026-11-28');
  assert.equal(koreaDate(new Date('2026-11-28T15:00:00Z')), '2026-11-29');
});
test('마감 상태는 초과·오늘·1~3일 임박·4일 이후를 구분한다', () => {
  const expected = [['2026-11-27', '기한 초과 1일'], ['2026-11-28', '오늘 마감'], ['2026-11-29', '마감 임박 D-1'], ['2026-12-01', '마감 임박 D-3'], ['2026-12-02', '예정 D-4']];
  for (const [due_date, label] of expected) assert.equal(deadline({ due_date, is_completed: false }, '2026-11-28').label, label);
});
test('완료 과제는 과거 마감이어도 완료로 표시한다', () => {
  assert.deepEqual(deadline({ due_date: '2020-01-01', is_completed: true }, '2026-11-28'), { kind: 'done', label: '완료' });
});
test('윤년과 연도 경계에서도 달력 날짜 차이를 계산한다', () => {
  assert.equal(deadline({ due_date: '2028-03-01', is_completed: false }, '2028-02-28').label, '마감 임박 D-2');
  assert.equal(deadline({ due_date: '2027-01-01', is_completed: false }, '2026-12-31').label, '마감 임박 D-1');
});
