import React, { useState } from 'react';
import { Plus, Calendar, GripVertical } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Avatar } from '../components/Avatar';
import { PriorityIndicator } from '../components/StatusBadge';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';

interface KanbanBoardPageProps {
  tasks: Task[];
  projects: Project[];
  selectedProjectId: string;
  onSelectProject: (projectId: string) => void;
  searchQuery: string;
  onAddTaskInColumn: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
  onTasksChange: (updater: (prev: Task[]) => Task[]) => void;
  onRefresh: () => Promise<void>;
}

const COLUMNS: Array<{ status: TaskStatus; label: string; dotColor: string }> = [
  { status: 'TO DO', label: 'TO DO', dotColor: 'bg-slate-400' },
  { status: 'IN PROGRESS', label: 'IN PROGRESS', dotColor: 'bg-[#635BDB]' },
  { status: 'IN REVIEW', label: 'IN REVIEW', dotColor: 'bg-amber-500' },
  { status: 'DONE', label: 'DONE', dotColor: 'bg-emerald-500' },
];

export function KanbanBoardPage({
  tasks,
  projects,
  selectedProjectId,
  onSelectProject,
  searchQuery,
  onAddTaskInColumn,
  onOpenTask,
  onTasksChange,
  onRefresh,
}: KanbanBoardPageProps) {
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [moveError, setMoveError] = useState('');

  const filteredTasks = tasks.filter((t) => {
    if (selectedProjectId !== 'ALL' && t.project !== selectedProjectId) return false;
    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !t.title.toLowerCase().includes(q) &&
        !t.taskKey.toLowerCase().includes(q) &&
        !(t.labels || []).join(' ').toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const moveTaskToStatus = async (taskId: string, targetStatus: TaskStatus) => {
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === targetStatus) return;

    setMoveError('');
    const previousStatus = task.status;

    // Optimistic update
    onTasksChange((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      await apiRequest(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: targetStatus }),
      });
      await onRefresh();
    } catch (err) {
      // Revert on failure
      onTasksChange((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: previousStatus } : t))
      );
      setMoveError(err instanceof Error ? err.message : 'Unable to move task.');
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    setDragOverCol(null);
    if (id) {
      void moveTaskToStatus(id, targetStatus);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Board Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">Kanban Board</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Drag and drop cards between workflow columns to update status in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            aria-label="Filter by project"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.projectKey} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TaskPriority)}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <button
            type="button"
            onClick={() => onAddTaskInColumn('TO DO')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {moveError && (
        <div className="px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {moveError}
        </div>
      )}

      {/* 4-Column Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.status);
          const isDropTarget = dragOverCol === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverCol !== col.status) setDragOverCol(col.status);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.status) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(e, col.status)}
              className={`rounded-xl border transition-colors min-h-[460px] flex flex-col ${
                isDropTarget
                  ? 'bg-[#635BDB]/[0.05] border-[#635BDB]'
                  : 'bg-[#F0F2F6]/70 border-[#E8EAF0]'
              }`}
            >
              {/* Column Header */}
              <div className="px-3.5 py-3 flex items-center justify-between border-b border-[#E8EAF0]/80">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                  <h2 className="text-xs font-bold tracking-wider text-[#20212B]">
                    {col.label}
                  </h2>
                  <span className="font-mono text-[11px] font-semibold text-[#777D8C] tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddTaskInColumn(col.status)}
                  aria-label={`Add task to ${col.label}`}
                  className="p-1 rounded hover:bg-white text-[#777D8C] hover:text-[#20212B] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Column Cards */}
              <div className="p-2.5 space-y-2.5 flex-1">
                {colTasks.length === 0 ? (
                  <div className="py-10 px-3 text-center text-xs text-[#777D8C] border border-dashed border-[#E8EAF0] rounded-lg">
                    Drop a task here
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isOverdue =
                      task.status !== 'DONE' &&
                      task.dueDate &&
                      new Date(task.dueDate).getTime() < Date.now();

                    return (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task._id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onOpenTask(task)}
                        className={`bg-white border border-[#E8EAF0] rounded-lg p-3.5 cursor-pointer hover:border-[#8B83EA] transition-all group ${
                          draggedTaskId === task._id ? 'opacity-50 scale-[0.98]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#777D8C] min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-[#777D8C]/40 group-hover:text-[#777D8C] shrink-0" />
                            <span className="font-mono font-medium text-[#635BDB]">
                              {task.taskKey}
                            </span>
                            {task.labels && task.labels.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{task.labels[0]}</span>
                              </>
                            )}
                          </div>
                          <PriorityIndicator priority={task.priority} />
                        </div>

                        <h3 className="mt-2 text-[13px] font-semibold text-[#20212B] leading-snug line-clamp-2">
                          {task.title}
                        </h3>

                        <div className="mt-3 pt-2.5 border-t border-[#E8EAF0] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[11px] tabular-nums">
                            {task.dueDate ? (
                              <span
                                className={`inline-flex items-center gap-1 ${
                                  isOverdue ? 'text-rose-600 font-medium' : 'text-[#777D8C]'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                {new Date(task.dueDate).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            ) : (
                              <span className="text-[#777D8C]/70">No due date</span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Accessible quick-move selector for mobile / keyboard */}
                            <select
                              value={task.status}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                e.stopPropagation();
                                void moveTaskToStatus(task._id, e.target.value as TaskStatus);
                              }}
                              aria-label={`Change status for ${task.taskKey}`}
                              className="text-[11px] text-[#777D8C] bg-[#F7F8FA] border border-[#E8EAF0] rounded px-1.5 py-0.5 focus:outline-none focus:border-[#635BDB]"
                            >
                              <option value="TO DO">To Do</option>
                              <option value="IN PROGRESS">In Progress</option>
                              <option value="IN REVIEW">In Review</option>
                              <option value="DONE">Done</option>
                            </select>

                            {task.assignedUser ? (
                              <Avatar
                                src={task.assignedUser.avatar}
                                name={task.assignedUser.name}
                                size="xs"
                              />
                            ) : (
                              <span
                                title="Unassigned"
                                className="w-5 h-5 rounded-full border border-dashed border-[#CBD5E1] inline-block"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
