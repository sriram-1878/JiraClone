import {
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Minus,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
} from 'lucide-react';
import type { ProjectStatus, TaskPriority, TaskStatus } from '../types';

export function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  switch (priority) {
    case 'Critical':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>Critical</span>
        </span>
      );
    case 'High':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <ArrowUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>High</span>
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#635BDB] whitespace-nowrap">
          <Minus className="w-3.5 h-3.5 text-[#635BDB] shrink-0" />
          <span>Medium</span>
        </span>
      );
    case 'Low':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777D8C] whitespace-nowrap">
          <ArrowDown className="w-3.5 h-3.5 text-[#777D8C] shrink-0" />
          <span>Low</span>
        </span>
      );
  }
}

export function StatusIndicator({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'DONE':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Done</span>
        </span>
      );
    case 'IN REVIEW':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>In Review</span>
        </span>
      );
    case 'IN PROGRESS':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#635BDB] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-[#635BDB] shrink-0" />
          <span>In Progress</span>
        </span>
      );
    case 'TO DO':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777D8C] whitespace-nowrap">
          <Circle className="w-3.5 h-3.5 text-[#777D8C] shrink-0" />
          <span>To Do</span>
        </span>
      );
  }
}

export function ProjectStatusText({ status }: { status: ProjectStatus }) {
  const styles: Record<ProjectStatus, string> = {
    Active: 'text-emerald-700',
    Planning: 'text-[#635BDB]',
    'On Hold': 'text-amber-700',
    Completed: 'text-[#777D8C]',
  };
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${styles[status] || 'text-[#777D8C]'}`}>
      {status}
    </span>
  );
}
