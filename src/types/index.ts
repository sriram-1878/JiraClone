export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskStatus = 'TO DO' | 'IN PROGRESS' | 'IN REVIEW' | 'DONE';
export type ProjectStatus = 'Planning' | 'Active' | 'On Hold' | 'Completed';

export type NavSection =
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'board'
  | 'calendar'
  | 'team'
  | 'reports'
  | 'settings';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  workspaces: string[];
  createdAt: string;
}

export interface TeamMember extends User {
  stats: {
    totalAssigned: number;
    completed: number;
    inProgress: number;
    overdue: number;
    completionRate: number;
  };
  tasks: Task[];
}

export interface Workspace {
  _id: string;
  name: string;
  slug: string;
  description: string;
  members: string[];
  createdBy: string;
  createdAt: string;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  projectKey: string;
  status: ProjectStatus;
  startDate: string | null;
  deadline: string | null;
  workspace: string;
  members: string[];
  createdBy: string;
  createdAt: string;
  memberDetails?: User[];
  creatorDetails?: User | null;
  totalTasks?: number;
  completedTasks?: number;
  progress?: number;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  taskKey: string;
  project: string;
  workspace: string;
  assignedTo: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  labels: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  projectDetails?: Project | null;
  assignedUser?: User | null;
  isOverdue?: boolean;
}

export interface Activity {
  _id: string;
  user: string;
  action: string;
  details: string;
  project: string | null;
  task: string | null;
  workspace: string;
  timestamp: string;
  userDetails?: User | null;
  projectDetails?: Project | null;
}

export interface DashboardData {
  stats: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    projectCompletionPct: number;
  };
  recentProjects: Project[];
  recentActivity: Activity[];
  upcomingDeadlines: Task[];
  statusDistribution: Record<TaskStatus, number>;
  priorityDistribution: Record<TaskPriority, number>;
}

export interface ReportsData {
  summary: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    overallCompletionRate: number;
  };
  projectCompletionRates: Array<{
    projectId: string;
    projectKey: string;
    name: string;
    status: ProjectStatus;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
  }>;
  priorityDistribution: Array<{ label: string; count: number }>;
  statusDistribution: Array<{ label: string; count: number }>;
  workloadByMember: Array<{
    userId: string;
    name: string;
    role: string;
    assigned: number;
    completed: number;
    pending: number;
  }>;
}
