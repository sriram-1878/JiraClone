import { useState } from 'react';
import { Plus, ArrowUpDown, Search, CheckSquare } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { PriorityIndicator } from '../components/StatusBadge';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';

interface TasksPageProps {
  tasks: Task[];
  projects: Project[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onCreateTask: () => void;
  onOpenTask: (task: Task) => void;
  onTasksChange: (updater: (prev: Task[]) => Task[]) => void;
  onRefresh: () => Promise<void>;
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function TasksPage({
  tasks,
  projects,
  searchQuery,
  onSearchChange,
  onCreateTask,
  onOpenTask,
  onTasksChange,
  onRefresh,
}: TasksPageProps) {
  const { user } = useAuth();
  const [scope, setScope] = useState<'ALL' | 'MINE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [projectFilter, setProjectFilter] = useState<'ALL' | string>('ALL');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'recent'>('deadline');

  const filtered = tasks
    .filter((t) => {
      if (scope === 'MINE' && t.assignedTo !== user?._id) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (projectFilter !== 'ALL' && t.project !== projectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.taskKey} ${t.title} ${t.description} ${(t.labels || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'deadline') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'priority') {
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    onTasksChange((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );
    try {
      await apiRequest(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      await onRefresh();
    } catch {
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">My Tasks</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Search, filter, sort by deadline, and update task statuses across projects.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateTask}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E8EAF0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg">
            <button
              type="button"
              onClick={() => setScope('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                scope === 'ALL' ? 'bg-white text-[#20212B] shadow-xs' : 'text-[#777D8C]'
              }`}
            >
              All Tasks
            </button>
            <button
              type="button"
              onClick={() => setScope('MINE')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                scope === 'MINE' ? 'bg-white text-[#20212B] shadow-xs' : 'text-[#777D8C]'
              }`}
            >
              Assigned to Me
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#777D8C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg text-[#20212B] focus:bg-white focus:border-[#635BDB] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="px-3 py-1.5 text-xs bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.projectKey} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TaskStatus)}
            aria-label="Filter by status"
            className="px-3 py-1.5 text-xs bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="TO DO">TO DO</option>
            <option value="IN PROGRESS">IN PROGRESS</option>
            <option value="IN REVIEW">IN REVIEW</option>
            <option value="DONE">DONE</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TaskPriority)}
            aria-label="Filter by priority"
            className="px-3 py-1.5 text-xs bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#777D8C]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority' | 'recent')}
              aria-label="Sort tasks"
              className="bg-transparent text-xs font-medium text-[#20212B] focus:outline-none"
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
              <option value="recent">Sort: Created</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <CheckSquare className="w-8 h-8 text-[#777D8C] mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-[#20212B]">No tasks match your filters</h3>
            <p className="text-xs text-[#777D8C] mt-1">
              Clear active filters or create a new task.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8EAF0] bg-[#F7F8FA] text-[11px] font-semibold text-[#777D8C]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Task ID</th>
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Project</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Assignee</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAF0] text-xs">
                {filtered.map((task) => {
                  const isOverdue =
                    task.status !== 'DONE' &&
                    task.dueDate &&
                    new Date(task.dueDate).getTime() < Date.now();

                  return (
                    <tr
                      key={task._id}
                      onClick={() => onOpenTask(task)}
                      className="hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#635BDB] whitespace-nowrap">
                        {task.taskKey}
                      </td>
                      <td className="py-2.5 px-4 max-w-md">
                        <div className="font-medium text-[#20212B] truncate">{task.title}</div>
                        {task.labels && task.labels.length > 0 && (
                          <div className="text-[11px] text-[#777D8C] truncate">
                            {task.labels.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-[#777D8C] whitespace-nowrap">
                        {task.projectDetails?.name || task.projectDetails?.projectKey || '—'}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {task.assignedUser ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              src={task.assignedUser.avatar}
                              name={task.assignedUser.name}
                              size="xs"
                            />
                            <span className="text-[#20212B]">{task.assignedUser.name}</span>
                          </div>
                        ) : (
                          <span className="text-[#777D8C]">Unassigned</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <PriorityIndicator priority={task.priority} />
                      </td>
                      <td
                        className="py-2.5 px-4 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          value={task.status}
                          onChange={(e) =>
                            void handleStatusChange(task._id, e.target.value as TaskStatus)
                          }
                          aria-label={`Status for ${task.taskKey}`}
                          className="px-2 py-1 text-xs font-medium bg-[#F7F8FA] border border-[#E8EAF0] rounded-md text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                        >
                          <option value="TO DO">TO DO</option>
                          <option value="IN PROGRESS">IN PROGRESS</option>
                          <option value="IN REVIEW">IN REVIEW</option>
                          <option value="DONE">DONE</option>
                        </select>
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums ${
                          isOverdue ? 'text-rose-600 font-semibold' : 'text-[#777D8C]'
                        }`}
                      >
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
