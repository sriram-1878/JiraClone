import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { Response } from 'express';
import { dbStore } from '../data/store.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

const VALID_ROLES = ['Admin', 'Project Manager', 'Developer', 'Designer', 'QA Engineer'];
const AVATAR_POOL = [
  '/src/assets/images/avatar_senior_engineer_1795773823861.jpg',
  '/src/assets/images/avatar_design_lead_1795773823741.jpg',
  '/src/assets/images/avatar_qa_architect_1795773824501.jpg',
  '/src/assets/images/avatar_product_lead_1795773822603.jpg',
];

export async function listUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const [members, tasks] = await Promise.all([
      dbStore.listUsersByWorkspace(req.workspaceId),
      dbStore.listTasks(req.workspaceId),
    ]);

    const now = Date.now();
    const enriched = members.map((member) => {
      const assignedTasks = tasks.filter((t) => t.assignedTo === member._id);
      const completedTasks = assignedTasks.filter((t) => t.status === 'DONE').length;
      const inProgressTasks = assignedTasks.filter(
        (t) => t.status === 'IN PROGRESS' || t.status === 'IN REVIEW'
      ).length;
      const overdueTasks = assignedTasks.filter(
        (t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate).getTime() < now
      ).length;
      const completionRate =
        assignedTasks.length > 0 ? Math.round((completedTasks / assignedTasks.length) * 100) : 0;

      return {
        ...member,
        stats: {
          totalAssigned: assignedTasks.length,
          completed: completedTasks,
          inProgress: inProgressTasks,
          overdue: overdueTasks,
          completionRate,
        },
        tasks: assignedTasks,
      };
    });

    res.json({ users: enriched });
  } catch (err) {
    console.error('[List Users Error]', err);
    res.status(500).json({ message: 'Failed to load team members.' });
  }
}

export async function createUserMember(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const { name, email, role, password, avatar } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ message: 'Member name must be at least 2 characters.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ message: 'Please enter a valid email address.' });
      return;
    }

    const existing = await dbStore.findUserByEmail(email);
    if (existing) {
      await dbStore.addMemberToWorkspace(req.workspaceId, existing._id);
      await dbStore.logActivity({
        user: req.user._id,
        action: 'added team member',
        details: `${existing.name} (${existing.role})`,
        workspace: req.workspaceId,
      });
      res.status(200).json({ user: existing, message: `${existing.name} added to workspace.` });
      return;
    }

    const memberRole = typeof role === 'string' && VALID_ROLES.includes(role) ? role : 'Developer';
    const rawPass =
      typeof password === 'string' && password.length >= 6
        ? password
        : crypto.randomBytes(16).toString('hex');
    const hashedPassword = await bcrypt.hash(rawPass, 10);

    const existingMembers = await dbStore.listUsersByWorkspace(req.workspaceId);
    const chosenAvatar =
      typeof avatar === 'string' && avatar.startsWith('/src/assets/')
        ? avatar
        : AVATAR_POOL[existingMembers.length % AVATAR_POOL.length];

    const created = await dbStore.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: memberRole,
      avatar: chosenAvatar,
      workspaces: [req.workspaceId],
    });

    await dbStore.addMemberToWorkspace(req.workspaceId, created._id);

    await dbStore.logActivity({
      user: req.user._id,
      action: 'added team member',
      details: `${created.name} (${created.role})`,
      workspace: req.workspaceId,
    });

    res.status(201).json({ user: created, message: `${created.name} added to team.` });
  } catch (err) {
    console.error('[Create User Member Error]', err);
    res.status(500).json({ message: 'Failed to add team member.' });
  }
}
