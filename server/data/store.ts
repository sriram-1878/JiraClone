import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { isMongoConnected } from '../config/db.ts';
import { UserModel } from '../models/User.ts';
import { WorkspaceModel } from '../models/Workspace.ts';
import { ProjectModel } from '../models/Project.ts';
import { TaskModel, type TaskPriority, type TaskStatus } from '../models/Task.ts';
import { ActivityModel } from '../models/Activity.ts';

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  avatar: string;
  workspaces: string[];
  createdAt: string;
}

export interface SafeUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  workspaces: string[];
  createdAt: string;
}

export interface WorkspaceRecord {
  _id: string;
  name: string;
  slug: string;
  description: string;
  members: string[];
  createdBy: string;
  createdAt: string;
}

export interface ProjectRecord {
  _id: string;
  name: string;
  description: string;
  projectKey: string;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed';
  startDate: string | null;
  deadline: string | null;
  workspace: string;
  members: string[];
  createdBy: string;
  createdAt: string;
}

export interface TaskRecord {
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
}

export interface ActivityRecord {
  _id: string;
  user: string;
  action: string;
  details: string;
  project: string | null;
  task: string | null;
  workspace: string;
  timestamp: string;
}

interface LocalDatabaseState {
  users: UserRecord[];
  workspaces: WorkspaceRecord[];
  projects: ProjectRecord[];
  tasks: TaskRecord[];
  activities: ActivityRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'flowboard-store.json');

function createObjectId(): string {
  return new mongoose.Types.ObjectId().toString();
}

export function sanitizeUser(user: UserRecord | Record<string, unknown>): SafeUser {
  const u = user as Record<string, unknown>;
  return {
    _id: String(u._id),
    name: String(u.name ?? ''),
    email: String(u.email ?? ''),
    role: String(u.role ?? 'Developer'),
    avatar: String(u.avatar ?? ''),
    workspaces: Array.isArray(u.workspaces) ? u.workspaces.map((w) => String(w)) : [],
    createdAt: u.createdAt ? new Date(String(u.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function readLocalState(): LocalDatabaseState {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { users: [], workspaces: [], projects: [], tasks: [], activities: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return { users: [], workspaces: [], projects: [], tasks: [], activities: [] };
  }
}

function writeLocalState(state: LocalDatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function toIdString(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && '_id' in val) {
    return String((val as { _id: unknown })._id);
  }
  return String(val);
}

function docToWorkspace(doc: Record<string, unknown>): WorkspaceRecord {
  return {
    _id: toIdString(doc._id),
    name: String(doc.name),
    slug: String(doc.slug),
    description: String(doc.description ?? ''),
    members: Array.isArray(doc.members) ? doc.members.map(toIdString) : [],
    createdBy: toIdString(doc.createdBy),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function docToProject(doc: Record<string, unknown>): ProjectRecord {
  return {
    _id: toIdString(doc._id),
    name: String(doc.name),
    description: String(doc.description ?? ''),
    projectKey: String(doc.projectKey),
    status: (doc.status as ProjectRecord['status']) || 'Active',
    startDate: doc.startDate ? new Date(String(doc.startDate)).toISOString() : null,
    deadline: doc.deadline ? new Date(String(doc.deadline)).toISOString() : null,
    workspace: toIdString(doc.workspace),
    members: Array.isArray(doc.members) ? doc.members.map(toIdString) : [],
    createdBy: toIdString(doc.createdBy),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function docToTask(doc: Record<string, unknown>): TaskRecord {
  return {
    _id: toIdString(doc._id),
    title: String(doc.title),
    description: String(doc.description ?? ''),
    taskKey: String(doc.taskKey),
    project: toIdString(doc.project),
    workspace: toIdString(doc.workspace),
    assignedTo: doc.assignedTo ? toIdString(doc.assignedTo) : null,
    priority: (doc.priority as TaskPriority) || 'Medium',
    status: (doc.status as TaskStatus) || 'TO DO',
    dueDate: doc.dueDate ? new Date(String(doc.dueDate)).toISOString() : null,
    labels: Array.isArray(doc.labels) ? doc.labels.map(String) : [],
    createdBy: toIdString(doc.createdBy),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : new Date().toISOString(),
  };
}

function docToActivity(doc: Record<string, unknown>): ActivityRecord {
  return {
    _id: toIdString(doc._id),
    user: toIdString(doc.user),
    action: String(doc.action),
    details: String(doc.details ?? ''),
    project: doc.project ? toIdString(doc.project) : null,
    task: doc.task ? toIdString(doc.task) : null,
    workspace: toIdString(doc.workspace),
    timestamp: doc.timestamp ? new Date(String(doc.timestamp)).toISOString() : new Date().toISOString(),
  };
}

export const dbStore = {
  // ---------------- USERS ----------------
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      if (!doc) return null;
      const d = doc as unknown as Record<string, unknown>;
      return {
        ...sanitizeUser(d),
        password: String(d.password),
      };
    }
    const state = readLocalState();
    return state.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async findUserById(id: string): Promise<SafeUser | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).select('-password').lean();
      return doc ? sanitizeUser(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    const found = state.users.find((u) => u._id === id);
    return found ? sanitizeUser(found) : null;
  },

  async findUserWithPasswordById(id: string): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean();
      if (!doc) return null;
      const d = doc as unknown as Record<string, unknown>;
      return {
        ...sanitizeUser(d),
        password: String(d.password),
      };
    }
    const state = readLocalState();
    return state.users.find((u) => u._id === id) ?? null;
  },

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    role?: string;
    avatar?: string;
    workspaces?: string[];
  }): Promise<SafeUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (isMongoConnected()) {
      const created = await UserModel.create({
        name: input.name.trim(),
        email: normalizedEmail,
        password: input.password,
        role: input.role || 'Developer',
        avatar: input.avatar || '',
        workspaces: input.workspaces || [],
      });
      return sanitizeUser(created.toObject() as unknown as Record<string, unknown>);
    }
    const state = readLocalState();
    const record: UserRecord = {
      _id: createObjectId(),
      name: input.name.trim(),
      email: normalizedEmail,
      password: input.password,
      role: input.role || 'Developer',
      avatar: input.avatar || '',
      workspaces: input.workspaces || [],
      createdAt: new Date().toISOString(),
    };
    state.users.push(record);
    writeLocalState(state);
    return sanitizeUser(record);
  },

  async updateUser(
    id: string,
    patch: Partial<{ name: string; role: string; avatar: string; password: string; workspaces: string[] }>
  ): Promise<SafeUser | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).select('-password').lean();
      return doc ? sanitizeUser(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    const idx = state.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    state.users[idx] = { ...state.users[idx], ...patch };
    writeLocalState(state);
    return sanitizeUser(state.users[idx]);
  },

  async listUsersByWorkspace(workspaceId: string): Promise<SafeUser[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) return [];
      const docs = await UserModel.find({ workspaces: workspaceId }).select('-password').sort({ createdAt: 1 }).lean();
      return docs.map((d) => sanitizeUser(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.users.filter((u) => u.workspaces.includes(workspaceId)).map(sanitizeUser);
  },

  // ---------------- WORKSPACES ----------------
  async listWorkspacesForUser(userId: string): Promise<WorkspaceRecord[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(userId)) return [];
      const docs = await WorkspaceModel.find({ members: userId }).sort({ createdAt: 1 }).lean();
      return docs.map((d) => docToWorkspace(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.workspaces.filter((w) => w.members.includes(userId));
  },

  async findWorkspaceById(id: string): Promise<WorkspaceRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await WorkspaceModel.findById(id).lean();
      return doc ? docToWorkspace(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    return state.workspaces.find((w) => w._id === id) ?? null;
  },

  async createWorkspace(input: {
    name: string;
    description?: string;
    createdBy: string;
    members?: string[];
  }): Promise<WorkspaceRecord> {
    const slug = input.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'workspace';
    const members = Array.from(new Set([input.createdBy, ...(input.members || [])]));

    if (isMongoConnected()) {
      const created = await WorkspaceModel.create({
        name: input.name.trim(),
        slug,
        description: input.description?.trim() || '',
        members,
        createdBy: input.createdBy,
      });
      const ws = docToWorkspace(created.toObject() as unknown as Record<string, unknown>);
      await UserModel.updateMany({ _id: { $in: members } }, { $addToSet: { workspaces: ws._id } });
      return ws;
    }

    const state = readLocalState();
    const record: WorkspaceRecord = {
      _id: createObjectId(),
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || '',
      members,
      createdBy: input.createdBy,
      createdAt: new Date().toISOString(),
    };
    state.workspaces.push(record);
    state.users = state.users.map((u) =>
      members.includes(u._id) && !u.workspaces.includes(record._id)
        ? { ...u, workspaces: [...u.workspaces, record._id] }
        : u
    );
    writeLocalState(state);
    return record;
  },

  async updateWorkspace(
    id: string,
    patch: Partial<{ name: string; description: string; members: string[] }>
  ): Promise<WorkspaceRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await WorkspaceModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return doc ? docToWorkspace(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    const idx = state.workspaces.findIndex((w) => w._id === id);
    if (idx === -1) return null;
    state.workspaces[idx] = { ...state.workspaces[idx], ...patch };
    writeLocalState(state);
    return state.workspaces[idx];
  },

  async addMemberToWorkspace(workspaceId: string, userId: string): Promise<void> {
    if (isMongoConnected()) {
      await WorkspaceModel.findByIdAndUpdate(workspaceId, { $addToSet: { members: userId } });
      await UserModel.findByIdAndUpdate(userId, { $addToSet: { workspaces: workspaceId } });
      return;
    }
    const state = readLocalState();
    const ws = state.workspaces.find((w) => w._id === workspaceId);
    if (ws && !ws.members.includes(userId)) ws.members.push(userId);
    const usr = state.users.find((u) => u._id === userId);
    if (usr && !usr.workspaces.includes(workspaceId)) usr.workspaces.push(workspaceId);
    writeLocalState(state);
  },

  // ---------------- PROJECTS ----------------
  async listProjects(workspaceId: string): Promise<ProjectRecord[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) return [];
      const docs = await ProjectModel.find({ workspace: workspaceId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => docToProject(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.projects
      .filter((p) => p.workspace === workspaceId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findProjectById(id: string): Promise<ProjectRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await ProjectModel.findById(id).lean();
      return doc ? docToProject(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    return state.projects.find((p) => p._id === id) ?? null;
  },

  async findProjectByKey(workspaceId: string, projectKey: string): Promise<ProjectRecord | null> {
    const upperKey = projectKey.trim().toUpperCase();
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) return null;
      const doc = await ProjectModel.findOne({ workspace: workspaceId, projectKey: upperKey }).lean();
      return doc ? docToProject(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    return state.projects.find((p) => p.workspace === workspaceId && p.projectKey === upperKey) ?? null;
  },

  async createProject(input: {
    name: string;
    description?: string;
    projectKey: string;
    status?: ProjectRecord['status'];
    startDate?: string | null;
    deadline?: string | null;
    workspace: string;
    members?: string[];
    createdBy: string;
  }): Promise<ProjectRecord> {
    const members = Array.from(new Set([input.createdBy, ...(input.members || [])]));
    const upperKey = input.projectKey.trim().toUpperCase();

    if (isMongoConnected()) {
      const created = await ProjectModel.create({
        name: input.name.trim(),
        description: input.description?.trim() || '',
        projectKey: upperKey,
        status: input.status || 'Active',
        startDate: input.startDate ? new Date(input.startDate) : null,
        deadline: input.deadline ? new Date(input.deadline) : null,
        workspace: input.workspace,
        members,
        createdBy: input.createdBy,
      });
      return docToProject(created.toObject() as unknown as Record<string, unknown>);
    }

    const state = readLocalState();
    const record: ProjectRecord = {
      _id: createObjectId(),
      name: input.name.trim(),
      description: input.description?.trim() || '',
      projectKey: upperKey,
      status: input.status || 'Active',
      startDate: input.startDate ? new Date(input.startDate).toISOString() : null,
      deadline: input.deadline ? new Date(input.deadline).toISOString() : null,
      workspace: input.workspace,
      members,
      createdBy: input.createdBy,
      createdAt: new Date().toISOString(),
    };
    state.projects.push(record);
    writeLocalState(state);
    return record;
  },

  async updateProject(
    id: string,
    patch: Partial<{
      name: string;
      description: string;
      projectKey: string;
      status: ProjectRecord['status'];
      startDate: string | null;
      deadline: string | null;
      members: string[];
    }>
  ): Promise<ProjectRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updateObj: Record<string, unknown> = { ...patch };
      if (patch.projectKey) updateObj.projectKey = patch.projectKey.trim().toUpperCase();
      if (patch.startDate !== undefined) updateObj.startDate = patch.startDate ? new Date(patch.startDate) : null;
      if (patch.deadline !== undefined) updateObj.deadline = patch.deadline ? new Date(patch.deadline) : null;
      const doc = await ProjectModel.findByIdAndUpdate(id, { $set: updateObj }, { new: true }).lean();
      return doc ? docToProject(doc as unknown as Record<string, unknown>) : null;
    }

    const state = readLocalState();
    const idx = state.projects.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    const current = state.projects[idx];
    state.projects[idx] = {
      ...current,
      ...patch,
      projectKey: patch.projectKey ? patch.projectKey.trim().toUpperCase() : current.projectKey,
      startDate:
        patch.startDate !== undefined
          ? patch.startDate
            ? new Date(patch.startDate).toISOString()
            : null
          : current.startDate,
      deadline:
        patch.deadline !== undefined
          ? patch.deadline
            ? new Date(patch.deadline).toISOString()
            : null
          : current.deadline,
    };
    writeLocalState(state);
    return state.projects[idx];
  },

  async deleteProject(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await ProjectModel.findByIdAndDelete(id);
      if (!deleted) return false;
      await TaskModel.deleteMany({ project: id });
      return true;
    }
    const state = readLocalState();
    const exists = state.projects.some((p) => p._id === id);
    if (!exists) return false;
    state.projects = state.projects.filter((p) => p._id !== id);
    state.tasks = state.tasks.filter((t) => t.project !== id);
    writeLocalState(state);
    return true;
  },

  // ---------------- TASKS ----------------
  async listTasks(workspaceId: string): Promise<TaskRecord[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) return [];
      const docs = await TaskModel.find({ workspace: workspaceId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => docToTask(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.tasks
      .filter((t) => t.workspace === workspaceId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listTasksByProject(projectId: string): Promise<TaskRecord[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
      const docs = await TaskModel.find({ project: projectId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => docToTask(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.tasks
      .filter((t) => t.project === projectId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findTaskById(id: string): Promise<TaskRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await TaskModel.findById(id).lean();
      return doc ? docToTask(doc as unknown as Record<string, unknown>) : null;
    }
    const state = readLocalState();
    return state.tasks.find((t) => t._id === id) ?? null;
  },

  async getNextTaskNumber(projectId: string): Promise<number> {
    const tasks = await this.listTasksByProject(projectId);
    let maxNum = 100;
    for (const t of tasks) {
      const parts = t.taskKey.split('-');
      const num = parseInt(parts[parts.length - 1] || '0', 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
    return maxNum + 1;
  },

  async createTask(input: {
    title: string;
    description?: string;
    taskKey: string;
    project: string;
    workspace: string;
    assignedTo?: string | null;
    priority?: TaskPriority;
    status?: TaskStatus;
    dueDate?: string | null;
    labels?: string[];
    createdBy: string;
  }): Promise<TaskRecord> {
    if (isMongoConnected()) {
      const created = await TaskModel.create({
        title: input.title.trim(),
        description: input.description?.trim() || '',
        taskKey: input.taskKey.toUpperCase(),
        project: input.project,
        workspace: input.workspace,
        assignedTo: input.assignedTo || null,
        priority: input.priority || 'Medium',
        status: input.status || 'TO DO',
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        labels: (input.labels || []).map((l) => l.trim()).filter(Boolean),
        createdBy: input.createdBy,
      });
      return docToTask(created.toObject() as unknown as Record<string, unknown>);
    }

    const now = new Date().toISOString();
    const state = readLocalState();
    const record: TaskRecord = {
      _id: createObjectId(),
      title: input.title.trim(),
      description: input.description?.trim() || '',
      taskKey: input.taskKey.toUpperCase(),
      project: input.project,
      workspace: input.workspace,
      assignedTo: input.assignedTo || null,
      priority: input.priority || 'Medium',
      status: input.status || 'TO DO',
      dueDate: input.dueDate ? new Date(input.dueDate).toISOString() : null,
      labels: (input.labels || []).map((l) => l.trim()).filter(Boolean),
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    };
    state.tasks.push(record);
    writeLocalState(state);
    return record;
  },

  async updateTask(
    id: string,
    patch: Partial<{
      title: string;
      description: string;
      project: string;
      assignedTo: string | null;
      priority: TaskPriority;
      status: TaskStatus;
      dueDate: string | null;
      labels: string[];
    }>
  ): Promise<TaskRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updateObj: Record<string, unknown> = { ...patch };
      if (patch.dueDate !== undefined) updateObj.dueDate = patch.dueDate ? new Date(patch.dueDate) : null;
      const doc = await TaskModel.findByIdAndUpdate(id, { $set: updateObj }, { new: true }).lean();
      return doc ? docToTask(doc as unknown as Record<string, unknown>) : null;
    }

    const state = readLocalState();
    const idx = state.tasks.findIndex((t) => t._id === id);
    if (idx === -1) return null;
    const current = state.tasks[idx];
    state.tasks[idx] = {
      ...current,
      ...patch,
      dueDate:
        patch.dueDate !== undefined
          ? patch.dueDate
            ? new Date(patch.dueDate).toISOString()
            : null
          : current.dueDate,
      updatedAt: new Date().toISOString(),
    };
    writeLocalState(state);
    return state.tasks[idx];
  },

  async deleteTask(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await TaskModel.findByIdAndDelete(id);
      return Boolean(deleted);
    }
    const state = readLocalState();
    const exists = state.tasks.some((t) => t._id === id);
    if (!exists) return false;
    state.tasks = state.tasks.filter((t) => t._id !== id);
    writeLocalState(state);
    return true;
  },

  // ---------------- ACTIVITY ----------------
  async logActivity(input: {
    user: string;
    action: string;
    details: string;
    project?: string | null;
    task?: string | null;
    workspace: string;
  }): Promise<ActivityRecord> {
    if (isMongoConnected()) {
      const created = await ActivityModel.create({
        user: input.user,
        action: input.action,
        details: input.details,
        project: input.project || null,
        task: input.task || null,
        workspace: input.workspace,
      });
      return docToActivity(created.toObject() as unknown as Record<string, unknown>);
    }

    const state = readLocalState();
    const record: ActivityRecord = {
      _id: createObjectId(),
      user: input.user,
      action: input.action,
      details: input.details,
      project: input.project || null,
      task: input.task || null,
      workspace: input.workspace,
      timestamp: new Date().toISOString(),
    };
    state.activities.unshift(record);
    if (state.activities.length > 200) {
      state.activities = state.activities.slice(0, 200);
    }
    writeLocalState(state);
    return record;
  },

  async listActivities(workspaceId: string, limit = 20): Promise<ActivityRecord[]> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) return [];
      const docs = await ActivityModel.find({ workspace: workspaceId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => docToActivity(d as unknown as Record<string, unknown>));
    }
    const state = readLocalState();
    return state.activities
      .filter((a) => a.workspace === workspaceId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, limit);
  },
};
