import { useMemo } from 'react';
import type { ChartConfiguration } from 'chart.js';
import { Download } from 'lucide-react';
import { ChartCanvas } from '../components/ChartCanvas';
import type { ReportsData } from '../types';

interface ReportsPageProps {
  data: ReportsData | null;
  loading: boolean;
}

export function ReportsPage({ data, loading }: ReportsPageProps) {
  const projectRateConfig = useMemo<ChartConfiguration<'bar'> | null>(() => {
    if (!data || data.projectCompletionRates.length === 0) return null;
    return {
      type: 'bar',
      data: {
        labels: data.projectCompletionRates.map((p) => `${p.projectKey} · ${p.name}`),
        datasets: [
          {
            label: 'Completion Rate (%)',
            data: data.projectCompletionRates.map((p) => p.completionRate),
            backgroundColor: '#635BDB',
            borderRadius: 6,
            maxBarThickness: 26,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#E8EAF0' },
            ticks: { color: '#777D8C', callback: (v) => `${v}%` },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#20212B', font: { size: 11 } },
          },
        },
        plugins: { legend: { display: false } },
      },
    };
  }, [data]);

  const priorityConfig = useMemo<ChartConfiguration<'doughnut'> | null>(() => {
    if (!data) return null;
    return {
      type: 'doughnut',
      data: {
        labels: data.priorityDistribution.map((p) => p.label),
        datasets: [
          {
            data: data.priorityDistribution.map((p) => p.count),
            backgroundColor: ['#E11D48', '#D97706', '#635BDB', '#94A3B8'],
            borderColor: '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 10, padding: 14, color: '#777D8C', font: { size: 11 } },
          },
        },
      },
    };
  }, [data]);

  const statusConfig = useMemo<ChartConfiguration<'bar'> | null>(() => {
    if (!data) return null;
    return {
      type: 'bar',
      data: {
        labels: data.statusDistribution.map((s) => s.label),
        datasets: [
          {
            label: 'Tasks',
            data: data.statusDistribution.map((s) => s.count),
            backgroundColor: ['#94A3B8', '#635BDB', '#F59E0B', '#10B981'],
            borderRadius: 6,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#777D8C' },
            grid: { color: '#E8EAF0' },
          },
          x: {
            grid: { display: false },
            ticks: { color: '#20212B', font: { size: 11 } },
          },
        },
        plugins: { legend: { display: false } },
      },
    };
  }, [data]);

  const workloadConfig = useMemo<ChartConfiguration<'bar'> | null>(() => {
    if (!data || data.workloadByMember.length === 0) return null;
    return {
      type: 'bar',
      data: {
        labels: data.workloadByMember.map((m) => m.name),
        datasets: [
          {
            label: 'Completed',
            data: data.workloadByMember.map((m) => m.completed),
            backgroundColor: '#10B981',
            borderRadius: 4,
          },
          {
            label: 'Pending',
            data: data.workloadByMember.map((m) => m.pending),
            backgroundColor: '#8B83EA',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: '#20212B', font: { size: 11 } } },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#777D8C' },
            grid: { color: '#E8EAF0' },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 10, padding: 14, color: '#777D8C', font: { size: 11 } },
          },
        },
      },
    };
  }, [data]);

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['Project Key', 'Project Name', 'Status', 'Total Tasks', 'Completed Tasks', 'Completion %'],
      ...data.projectCompletionRates.map((p) => [
        p.projectKey,
        `"${p.name.replace(/"/g, '""')}"`,
        p.status,
        String(p.totalTasks),
        String(p.completedTasks),
        `${p.completionRate}%`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flowboard-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-[#E8EAF0] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const summary = data?.summary || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    overallCompletionRate: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">Reports &amp; Analytics</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Live workspace metrics computed directly from database records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!data}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#20212B] bg-white border border-[#E8EAF0] hover:bg-[#F7F8FA] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Total Tasks</div>
          <div className="mt-1.5 text-2xl font-bold text-[#20212B] tabular-nums">
            {summary.totalTasks}
          </div>
        </div>
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Completed Tasks</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {summary.completedTasks}
          </div>
        </div>
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Pending Tasks</div>
          <div className="mt-1.5 text-2xl font-bold text-[#635BDB] tabular-nums">
            {summary.pendingTasks}
          </div>
        </div>
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-4">
          <div className="text-xs font-medium text-[#777D8C]">Overdue Tasks</div>
          <div
            className={`mt-1.5 text-2xl font-bold tabular-nums ${
              summary.overdueTasks > 0 ? 'text-rose-600' : 'text-[#20212B]'
            }`}
          >
            {summary.overdueTasks}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#20212B]">Project Completion Rates</h2>
          <p className="text-xs text-[#777D8C] mt-0.5 mb-4">
            Overall completion: {summary.overallCompletionRate}%
          </p>
          <div className="h-64">
            {projectRateConfig ? (
              <ChartCanvas config={projectRateConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                No project data available.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#20212B]">Task Distribution by Priority</h2>
          <p className="text-xs text-[#777D8C] mt-0.5 mb-4">
            Breakdown across Critical, High, Medium, and Low
          </p>
          <div className="h-64">
            {priorityConfig && summary.totalTasks > 0 ? (
              <ChartCanvas config={priorityConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                No task priority data available.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#20212B]">Task Distribution by Status</h2>
          <p className="text-xs text-[#777D8C] mt-0.5 mb-4">
            Current workflow stage counts
          </p>
          <div className="h-64">
            {statusConfig && summary.totalTasks > 0 ? (
              <ChartCanvas config={statusConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                No task status data available.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E8EAF0] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#20212B]">Team Workload Balance</h2>
          <p className="text-xs text-[#777D8C] mt-0.5 mb-4">
            Completed vs. pending tasks per team member
          </p>
          <div className="h-64">
            {workloadConfig ? (
              <ChartCanvas config={workloadConfig} />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#777D8C]">
                No team workload data available.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
