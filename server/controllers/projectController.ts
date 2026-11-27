import type { Response } from 'express';
import { dbStore } from '../data/store.ts';
import { seedWorkspaceData } from '../data/seed.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

const VALID_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed'] as const;

export async function listProjects(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized workspace access.' });
      return;
    }

    const [projects, tasks, users] = await Promise.all([
      dbStore.listProjects(req.workspaceId),
      dbStore.listTasks(req.workspaceId),
      dbStore.listUsersByWorkspace(req.workspaceId),
    ]);

    const userMap = new Map(users.map((u) => [u._id, u]));

    const enriched = projects.map((project) => {
      const projectTasks = tasks.filter((t) => t.project === project._id);
      const totalTasks = projectTasks.length;
      const completedTasks = projectTasks.filter((t) => t.status === 'DONE').length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        ...project,
        memberDetails: project.members.map((id) => userMap.get(id)).filter(Boolean),
        creatorDetails: userMap.get(project.createdBy) || null,
        totalTasks,
        completedTasks,
        progress,
      };
    });

    res.json({ projects: enriched });
  } catch (err) {
    console.error('[List Projects Error]', err);
    res.status(500).json({ message: 'Failed to load projects.' });
  }
}

export async function createProject(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const { name, description, projectKey, status, startDate, deadline, members } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ message: 'Project name must be at least 2 characters.' });
      return;
    }

    const rawKey =
      typeof projectKey === 'string' && projectKey.trim().length >= 2
        ? projectKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
        : name
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4) || 'PRJ';

    if (rawKey.length < 2) {
      res.status(400).json({ message: 'Project key must contain at least 2 alphanumeric characters.' });
      return;
    }

    const existingKey = await dbStore.findProjectByKey(req.workspaceId, rawKey);
    if (existingKey) {
      res.status(409).json({ message: `Project key "${rawKey}" is already in use.` });
      return;
    }

    const validStatus =
      typeof status === 'string' && (VALID_STATUSES as readonly string[]).includes(status)
        ? (status as (typeof VALID_STATUSES)[number])
        : 'Active';

    const cleanMembers = Array.isArray(members)
      ? members.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
      : [];

    const created = await dbStore.createProject({
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      projectKey: rawKey,
      status: validStatus,
      startDate: typeof startDate === 'string' && startDate ? startDate : null,
      deadline: typeof deadline === 'string' && deadline ? deadline : null,
      workspace: req.workspaceId,
      members: cleanMembers,
      createdBy: req.user._id,
    });

    await dbStore.logActivity({
      user: req.user._id,
      action: 'created project',
      details: `${created.projectKey} · ${created.name}`,
      project: created._id,
      workspace: req.workspaceId,
    });

    res.status(201).json({ project: created, message: 'Project created.' });
  } catch (err) {
    console.error('[Create Project Error]', err);
    res.status(500).json({ message: 'Failed to create project.' });
  }
}

export async function getProjectById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const project = await dbStore.findProjectById(id);
    if (!project || project.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Project not found.' });
      return;
    }

    const [tasks, users] = await Promise.all([
      dbStore.listTasksByProject(project._id),
      dbStore.listUsersByWorkspace(req.workspaceId),
    ]);
    const userMap = new Map(users.map((u) => [u._id, u]));

    const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
    const progress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    res.json({
      project: {
        ...project,
        memberDetails: project.members.map((m) => userMap.get(m)).filter(Boolean),
        totalTasks: tasks.length,
        completedTasks,
        progress,
      },
      tasks: tasks.map((t) => ({
        ...t,
        assignedUser: t.assignedTo ? userMap.get(t.assignedTo) || null : null,
      })),
    });
  } catch (err) {
    console.error('[Get Project Error]', err);
    res.status(500).json({ message: 'Failed to fetch project details.' });
  }
}

export async function updateProject(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const existing = await dbStore.findProjectById(id);
    if (!existing || existing.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Project not found.' });
      return;
    }

    const { name, description, projectKey, status, startDate, deadline, members } = req.body ?? {};
    const patch: Parameters<typeof dbStore.updateProject>[1] = {};

    if (typeof name === 'string' && name.trim().length >= 2) patch.name = name.trim();
    if (typeof description === 'string') patch.description = description.trim();
    if (typeof projectKey === 'string' && projectKey.trim().length >= 2) {
      const upper = projectKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (upper !== existing.projectKey) {
        const dup = await dbStore.findProjectByKey(req.workspaceId, upper);
        if (dup) {
          res.status(409).json({ message: `Project key "${upper}" already exists.` });
          return;
        }
      }
      patch.projectKey = upper;
    }
    if (typeof status === 'string' && (VALID_STATUSES as readonly string[]).includes(status)) {
      patch.status = status as (typeof VALID_STATUSES)[number];
    }
    if (startDate !== undefined) patch.startDate = typeof startDate === 'string' && startDate ? startDate : null;
    if (deadline !== undefined) patch.deadline = typeof deadline === 'string' && deadline ? deadline : null;
    if (Array.isArray(members)) {
      patch.members = members.filter((m): m is string => typeof m === 'string' && m.trim().length > 0);
    }

    const updated = await dbStore.updateProject(id, patch);
    if (updated) {
      await dbStore.logActivity({
        user: req.user._id,
        action: 'updated project',
        details: `${updated.projectKey} · ${updated.name}`,
        project: updated._id,
        workspace: req.workspaceId,
      });
    }

    res.json({ project: updated, message: 'Project updated.' });
  } catch (err) {
    console.error('[Update Project Error]', err);
    res.status(500).json({ message: 'Failed to update project.' });
  }
}

export async function deleteProject(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const existing = await dbStore.findProjectById(id);
    if (!existing || existing.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Project not found.' });
      return;
    }

    await dbStore.deleteProject(id);
    await dbStore.logActivity({
      user: req.user._id,
      action: 'deleted project',
      details: `${existing.projectKey} · ${existing.name}`,
      workspace: req.workspaceId,
    });

    res.json({ message: 'Project and its tasks deleted.' });
  } catch (err) {
    console.error('[Delete Project Error]', err);
    res.status(500).json({ message: 'Failed to delete project.' });
  }
}

export async function seedSampleSprint(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    await seedWorkspaceData(req.workspaceId, req.user._id);
    res.json({ message: 'Sample sprint projects and tasks added to your workspace.' });
  } catch (err) {
    console.error('[Seed Sample Error]', err);
    res.status(500).json({ message: 'Failed to populate sample data.' });
  }
}
