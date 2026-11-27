import { useMemo } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  ArrowRight,
  CalendarClock,
  FolderPlus,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ChartCanvas } from '../components/ChartCanvas';
import { Avatar } from '../components/Avatar';
import { PriorityIndicator, ProjectStatusText } from '../components/StatusBadge';
import type { DashboardData, NavSection, Project, Task } from '../types';

interface DashboardPageProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenProject: (project: Project) => void;
  onOpenTask: (task: Task) => void;
  onCreateProject: () => void;
  onSeedSampleData: () => Promise<void>;
}

export function DashboardPage({
  data,
  loading,
  onNavigate,
  onOpenProject,
  onOpenTask,
  onCreateProject,
  onSeedSampleData,
}: DashboardPageProps) {
  const { user, activeWorkspace } = useAuth();

  const statusChartConfig = useMemo<ChartConfiguration<'doughnut'> | null>(() => {
    if (!data) return null;
    const dist = data.statusDistribution;
    return {
      type: 'doughnut',
      data: {
        labels: ['To Do', 'In Progress', 'In Review', 'Done'],
        datasets: [
          {
            data: [dist['TO DO'], dist['IN PROGRESS'], dist['IN REVIEW'], dist.DONE],
            backgroundColor: ['#CBD5E1', '#635BDB', '#F59E0B', '#10B981'],
            borderColor: '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              padding: 14,
              color: '#777D8C',
              font: { size: 11, family: 'Plus Jakarta Sans' },
            },
          },
        },
      },
    };
  }, [data]);

  const progressChartConfig = useMemo<ChartConfiguration<'bar'> | null>(() => {
    if (!data || data.recentProjects.length === 0) return null;
    return {
      type: 'bar',
      data: {
        labels: data.recentProjects.map((p) => p.projectKey),
        datasets: [
          {
            label: 'Completion %',
            data: data.recentProjects.map((p) => p.progress ?? 0),
            backgroundColor: '#635BDB',
            hoverBackgroundColor: '#524BC7',
            borderRadius: 6,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#E8EAF0' },
            ticks: {
              color: '#777D8C',
              font: { size: 11 },
              callback: (val) => `${val}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: { color: '#20212B', font: { size: 11, weight: 'bold' } },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    };
  }, [data]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-16 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
          <div className="lg:col-span-5 h-72 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    projectCompletionPct: 0,
  };

  const firstName = user?.name.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Delivery overview for <span className="font-medium text-[#20212B]">{activeWorkspace?.name}</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('board')}
            className="px-3.5 py-2 text-xs font-semibold text-[#20212B] bg-white border border-[#E8EAF0] hover:bg-[#F7F8FA] rounded-lg transition-colors whitespace-nowrap"
          >
            Open Board
          </button>
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Empty Workspace Onboarding Banner */}
      {stats.totalProjects === 0 && (
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#20212B]">
              Your workspace is ready for its first sprint
            </h2>
            <p className="text-xs text-[#777D8C] mt-1 max-w-xl">
              Create your first project manually, or populate sample engineering projects and sprint tasks to explore the Kanban board and Chart.js analytics right away.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void onSeedSampleData()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#635BDB] bg-[#635BDB]/10 hover:bg-[#635BDB]/15 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Sample Sprint</span>
            </button>
            <button
              type="button"
              onClick={onCreateProject}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap"
            >
              Create First Project
            </button>
          </div>
        </div>
      )}

      {/* 5-Column KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Total Projects</div>
          <div className="mt-2 text-2xl font-bold text-[#20212B] tabular-nums">
            {stats.totalProjects}
          </div>
          <div className="mt-1 text-[11px] text-[#777D8C]">Active &amp; planned</div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Total Tasks</div>
          <div className="mt-2 text-2xl font-bold text-[#20212B] tabular-nums">
            {stats.totalTasks}
          </div>
          <div className="mt-1 text-[11px] text-[#777D8C]">Across workspace</div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Completed Tasks</div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.completedTasks}
          </div>
          <div className="mt-1 text-[11px] text-[#777D8C] tabular-nums">
            {stats.projectCompletionPct}% completion rate
          </div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Pending Tasks</div>
          <div className="mt-2 text-2xl font-bold text-[#635BDB] tabular-nums">
            {stats.pendingTasks}
          </div>
          <div className="mt-1 text-[11px] text-[#777D8C]">In queue &amp; active</div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4 col-span-2 sm:col-span-1">
          <div className="text-xs font-medium text-[#777D8C]">Overdue Tasks</div>
          <div
            className={`mt-2 text-2xl font-bold tabular-nums ${
              stats.overdueTasks > 0 ? 'text-rose-600' : 'text-[#20212B]'
            }`}
          >
            {stats.overdueTasks}
          </div>
          <div className="mt-1 text-[11px] text-[#777D8C]">Past due date</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E8EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#20212B]">Project Completion Progress</h2>
              <p className="text-xs text-[#777D8C] mt-0.5">
                Percentage of tasks marked Done per project
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#635BDB] tabular-nums">
              {stats.projectCompletionPct}% overall
            </span>
          </div>
          <div className="h-60">
            {progressChartConfig ? (
              <ChartCanvas config={progressChartConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                Add projects and tasks to view completion progress.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E8EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#20212B]">Task Status Breakdown</h2>
              <p className="text-xs text-[#777D8C] mt-0.5">Current workflow distribution</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-[#635BDB] hover:underline inline-flex items-center gap-1"
            >
              <span>Full Report</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="h-60">
            {statusChartConfig && stats.totalTasks > 0 ? (
              <ChartCanvas config={statusChartConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                No tasks recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Projects */}
        <div className="lg:col-span-5 bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8EAF0] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20212B]">Recent Projects</h2>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-[#635BDB] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-[#E8EAF0]">
            {!data || data.recentProjects.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#777D8C]">
                No projects yet.
              </div>
            ) : (
              data.recentProjects.map((project) => (
                <button
                  key={project._id}
                  type="button"
                  onClick={() => onOpenProject(project)}
                  className="w-full px-5 py-3.5 text-left hover:bg-[#F7F8FA] transition-colors block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#635BDB] shrink-0">
                        {project.projectKey}
                      </span>
                      <span className="text-xs font-semibold text-[#20212B] truncate">
                        {project.name}
                      </span>
                    </div>
                    <ProjectStatusText status={project.status} />
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-[#F7F8FA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#635BDB] rounded-full transition-all"
                        style={{ width: `${project.progress ?? 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#777D8C] tabular-nums shrink-0">
                      {project.completedTasks ?? 0}/{project.totalTasks ?? 0} · {project.progress ?? 0}%
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="lg:col-span-4 bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8EAF0] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20212B]">Upcoming Deadlines</h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#635BDB] hover:underline"
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-[#E8EAF0]">
            {!data || data.upcomingDeadlines.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#777D8C]">
                No pending task deadlines.
              </div>
            ) : (
              data.upcomingDeadlines.map((task) => (
                <button
                  key={task._id}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="w-full px-5 py-3 text-left hover:bg-[#F7F8FA] transition-colors block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#777D8C]">{task.taskKey}</span>
                    <PriorityIndicator priority={task.priority} />
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#20212B] truncate">
                    {task.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] tabular-nums">
                    {task.isOverdue ? (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        Overdue ({new Date(task.dueDate!).toLocaleDateString()})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#777D8C]">
                        <CalendarClock className="w-3 h-3" />
                        Due {new Date(task.dueDate!).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-3 bg-white border border-[#E8EAF0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8EAF0]">
            <h2 className="text-sm font-semibold text-[#20212B]">Recent Activity</h2>
          </div>
          <div className="divide-y divide-[#E8EAF0] max-h-[340px] overflow-y-auto subtle-scroll">
            {!data || data.recentActivity.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#777D8C]">
                Activity will appear as your team updates tasks.
              </div>
            ) : (
              data.recentActivity.slice(0, 8).map((item) => (
                <div key={item._id} className="px-4 py-3 flex items-start gap-2.5">
                  <Avatar
                    src={item.userDetails?.avatar}
                    name={item.userDetails?.name || 'User'}
                    size="xs"
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="text-[#20212B] leading-snug">
                      <span className="font-semibold">{item.userDetails?.name || 'Member'}</span>{' '}
                      <span className="text-[#777D8C]">{item.action}</span>
                    </p>
                    {item.details && (
                      <p className="text-[11px] text-[#777D8C] truncate mt-0.5">{item.details}</p>
                    )}
                    <p className="text-[11px] text-[#777D8C]/75 mt-0.5 tabular-nums">
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
