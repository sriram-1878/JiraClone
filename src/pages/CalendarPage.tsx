import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, FolderKanban, CheckCircle2, Clock } from 'lucide-react';
import type { Project, Task } from '../types';

interface CalendarPageProps {
  tasks: Task[];
  projects: Project[];
  onOpenTask: (task: Task) => void;
}

interface CalendarEvent {
  id: string;
  dateKey: string;
  kind: 'task' | 'project';
  title: string;
  keyCode: string;
  completed: boolean;
  task?: Task;
  project?: Project;
}

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

export function CalendarPage({ tasks, projects, onOpenTask }: CalendarPageProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [filter, setFilter] = useState<'ALL' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    for (const t of tasks) {
      if (!t.dueDate) continue;
      const isDone = t.status === 'DONE';
      if (filter === 'UPCOMING' && isDone) continue;
      if (filter === 'COMPLETED' && !isDone) continue;
      const key = toDateKey(t.dueDate);
      const list = map.get(key) || [];
      list.push({
        id: `t-${t._id}`,
        dateKey: key,
        kind: 'task',
        title: t.title,
        keyCode: t.taskKey,
        completed: isDone,
        task: t,
      });
      map.set(key, list);
    }

    for (const p of projects) {
      if (!p.deadline) continue;
      const isDone = p.status === 'Completed';
      if (filter === 'UPCOMING' && isDone) continue;
      if (filter === 'COMPLETED' && !isDone) continue;
      const key = toDateKey(p.deadline);
      const list = map.get(key) || [];
      list.push({
        id: `p-${p._id}`,
        dateKey: key,
        kind: 'project',
        title: `${p.name} Deadline`,
        keyCode: p.projectKey,
        completed: isDone,
        project: p,
      });
      map.set(key, list);
    }

    return map;
  }, [tasks, projects, filter]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: Array<{
      date: Date;
      dateKey: string;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      cells.push({
        date: d,
        dateKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`,
        inCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({
        date: d,
        dateKey: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        inCurrentMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(year, month + 1, day);
      cells.push({
        date: d,
        dateKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`,
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [year, month]);

  const todayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }, []);

  const selectedEvents = selectedDateKey ? eventsByDay.get(selectedDateKey) || [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">Calendar</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Track task due dates and project delivery deadlines across sprints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E8EAF0] rounded-lg">
            {(['ALL', 'UPCOMING', 'COMPLETED'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filter === item
                    ? 'bg-[#635BDB] text-white'
                    : 'text-[#777D8C] hover:text-[#20212B]'
                }`}
              >
                {item === 'ALL' ? 'All' : item === 'UPCOMING' ? 'Upcoming' : 'Completed'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-white border border-[#E8EAF0] rounded-lg p-1">
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              aria-label="Previous month"
              className="p-1.5 rounded hover:bg-[#F7F8FA] text-[#777D8C] hover:text-[#20212B]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="px-3 py-1 text-xs font-semibold text-[#20212B] hover:bg-[#F7F8FA] rounded"
            >
              {monthLabel}
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              aria-label="Next month"
              className="p-1.5 rounded hover:bg-[#F7F8FA] text-[#777D8C] hover:text-[#20212B]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Monthly Grid */}
        <div className="xl:col-span-9 bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#E8EAF0] bg-[#F7F8FA]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div
                key={day}
                className="py-2.5 px-2 text-center text-[11px] font-semibold text-[#777D8C]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#E8EAF0]">
            {calendarCells.map((cell) => {
              const events = eventsByDay.get(cell.dateKey) || [];
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <div
                  key={cell.dateKey}
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={`min-h-[104px] p-2 cursor-pointer transition-colors ${
                    !cell.inCurrentMonth ? 'bg-[#F7F8FA]/60 text-[#777D8C]/50' : 'bg-white'
                  } ${isSelected ? 'ring-2 ring-inset ring-[#635BDB]' : 'hover:bg-[#F7F8FA]'}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-semibold tabular-nums w-6 h-6 flex items-center justify-center rounded-full ${
                        isToday ? 'bg-[#635BDB] text-white' : ''
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {events.length > 0 && (
                      <span className="font-mono text-[10px] text-[#777D8C] tabular-nums">
                        {events.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {events.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (ev.task) onOpenTask(ev.task);
                          else setSelectedDateKey(cell.dateKey);
                        }}
                        className={`w-full text-left px-1.5 py-0.5 rounded text-[11px] truncate font-medium transition-colors ${
                          ev.kind === 'project'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200/70'
                            : ev.completed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#635BDB]/10 text-[#4B44B8]'
                        }`}
                      >
                        {ev.keyCode} · {ev.title}
                      </button>
                    ))}
                    {events.length > 3 && (
                      <div className="text-[10px] text-[#777D8C] px-1">
                        +{events.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="xl:col-span-3 bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E8EAF0]">
            <h2 className="text-sm font-semibold text-[#20212B]">
              {selectedDateKey
                ? new Date(`${selectedDateKey}T12:00:00`).toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Select a date'}
            </h2>
            <p className="text-xs text-[#777D8C] mt-0.5">
              {selectedDateKey
                ? `${selectedEvents.length} scheduled item${selectedEvents.length === 1 ? '' : 's'}`
                : 'Click any day on the calendar to inspect deadlines.'}
            </p>
          </div>

          <div className="divide-y divide-[#E8EAF0]">
            {selectedDateKey && selectedEvents.length === 0 && (
              <div className="p-6 text-center text-xs text-[#777D8C]">
                No deadlines scheduled for this day.
              </div>
            )}
            {selectedEvents.map((ev) => (
              <div key={ev.id} className="p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#635BDB]">{ev.keyCode}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#777D8C]">
                    {ev.kind === 'project' ? (
                      <>
                        <FolderKanban className="w-3 h-3 text-amber-600" />
                        <span>Project</span>
                      </>
                    ) : ev.completed ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3 text-[#635BDB]" />
                        <span>Due</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="font-medium text-[#20212B]">{ev.title}</div>
                {ev.task && (
                  <button
                    type="button"
                    onClick={() => onOpenTask(ev.task!)}
                    className="text-xs font-semibold text-[#635BDB] hover:underline"
                  >
                    Open Task Details
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
