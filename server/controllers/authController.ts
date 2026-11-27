import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { dbStore, sanitizeUser } from '../data/store.ts';
import { seedWorkspaceData } from '../data/seed.ts';
import {
  type AuthenticatedRequest,
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} from '../middleware/auth.ts';
import { getStorageMode, getConnectionError } from '../config/db.ts';

const VALID_ROLES = ['Admin', 'Project Manager', 'Developer', 'Designer', 'QA Engineer'];

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, role, workspaceName, includeStarterData } = req.body ?? {};

    if (!isNonEmptyString(name) || name.trim().length < 2) {
      res.status(400).json({ message: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isNonEmptyString(email) || !isValidEmail(email)) {
      res.status(400).json({ message: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters long.' });
      return;
    }

    const existing = await dbStore.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    const userRole = typeof role === 'string' && VALID_ROLES.includes(role) ? role : 'Admin';
    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUser = await dbStore.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: userRole,
      avatar: '/src/assets/images/avatar_product_lead_1795773822603.jpg',
    });

    const wsName = isNonEmptyString(workspaceName)
      ? workspaceName.trim()
      : `${name.trim().split(' ')[0]}'s Workspace`;

    const workspace = await dbStore.createWorkspace({
      name: wsName,
      description: 'Primary engineering and product delivery workspace',
      createdBy: createdUser._id,
      members: [createdUser._id],
    });

    if (includeStarterData !== false) {
      await seedWorkspaceData(workspace._id, createdUser._id);
    }

    const updatedUser = await dbStore.findUserById(createdUser._id);
    const workspaces = await dbStore.listWorkspacesForUser(createdUser._id);
    const token = signAuthToken(createdUser._id);

    setAuthCookie(req, res, token);

    res.status(201).json({
      user: updatedUser || createdUser,
      workspaces,
      activeWorkspaceId: workspace._id,
      token,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    console.error('[Register Error]', err);
    res.status(500).json({ message: 'Unable to create account. Please try again.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body ?? {};

    if (!isNonEmptyString(email) || typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const userRecord = await dbStore.findUserByEmail(email);
    if (!userRecord) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, userRecord.password);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    let workspaces = await dbStore.listWorkspacesForUser(userRecord._id);
    if (workspaces.length === 0) {
      const ws = await dbStore.createWorkspace({
        name: `${userRecord.name.split(' ')[0]}'s Workspace`,
        createdBy: userRecord._id,
        members: [userRecord._id],
      });
      workspaces = [ws];
    }

    const token = signAuthToken(userRecord._id);
    setAuthCookie(req, res, token);

    res.json({
      user: sanitizeUser(userRecord),
      workspaces,
      activeWorkspaceId: workspaces[0]._id,
      token,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    console.error('[Login Error]', err);
    res.status(500).json({ message: 'Unable to sign in. Please try again.' });
  }
}

export async function demoLogin(req: Request, res: Response): Promise<void> {
  try {
    const demoEmail = 'maya.lin@flowboard.io';
    let userRecord = await dbStore.findUserByEmail(demoEmail);

    if (!userRecord) {
      const hashedPassword = await bcrypt.hash('FlowboardDemo!2026', 10);
      const created = await dbStore.createUser({
        name: 'Maya Lin',
        email: demoEmail,
        password: hashedPassword,
        role: 'Project Manager',
        avatar: '/src/assets/images/avatar_product_lead_1795773822603.jpg',
      });
      const ws = await dbStore.createWorkspace({
        name: 'Flowboard Engineering',
        description: 'Core platform delivery and design system sprints',
        createdBy: created._id,
        members: [created._id],
      });
      await seedWorkspaceData(ws._id, created._id);
      userRecord = await dbStore.findUserWithPasswordById(created._id);
    }

    if (!userRecord) {
      res.status(500).json({ message: 'Failed to initialize demo workspace.' });
      return;
    }

    const workspaces = await dbStore.listWorkspacesForUser(userRecord._id);
    const activeWs = workspaces[0] || (await dbStore.createWorkspace({
      name: 'Flowboard Engineering',
      createdBy: userRecord._id,
      members: [userRecord._id],
    }));

    const token = signAuthToken(userRecord._id);
    setAuthCookie(req, res, token);

    res.json({
      user: sanitizeUser(userRecord),
      workspaces: workspaces.length > 0 ? workspaces : [activeWs],
      activeWorkspaceId: activeWs._id,
      token,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    console.error('[Demo Login Error]', err);
    res.status(500).json({ message: 'Unable to start demo workspace.' });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  clearAuthCookie(req, res);
  res.json({ message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }
    const workspaces = await dbStore.listWorkspacesForUser(req.user._id);
    res.json({
      user: req.user,
      workspaces,
      activeWorkspaceId: req.workspaceId || workspaces[0]?._id || null,
      storageMode: getStorageMode(),
      connectionError: getConnectionError(),
    });
  } catch (err) {
    console.error('[GetMe Error]', err);
    res.status(500).json({ message: 'Failed to load profile.' });
  }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }
    const { name, role, avatar } = req.body ?? {};
    const patch: Partial<{ name: string; role: string; avatar: string }> = {};

    if (isNonEmptyString(name)) {
      if (name.trim().length < 2) {
        res.status(400).json({ message: 'Name must be at least 2 characters.' });
        return;
      }
      patch.name = name.trim();
    }
    if (typeof role === 'string' && VALID_ROLES.includes(role)) {
      patch.role = role;
    }
    if (typeof avatar === 'string') {
      // Only allow relative /src/assets/ paths or empty string (block javascript:/data: or arbitrary external URLs)
      if (avatar === '' || avatar.startsWith('/src/assets/')) {
        patch.avatar = avatar;
      }
    }

    const updated = await dbStore.updateUser(req.user._id, patch);
    res.json({ user: updated, message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('[Update Profile Error]', err);
    res.status(500).json({ message: 'Failed to update profile.' });
  }
}

export async function updatePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ message: 'Current and new passwords are required.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ message: 'New password must be at least 6 characters.' });
      return;
    }

    const userWithPass = await dbStore.findUserWithPasswordById(req.user._id);
    if (!userWithPass) {
      res.status(404).json({ message: 'Account not found.' });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, userWithPass.password);
    if (!matches) {
      res.status(400).json({ message: 'Current password is incorrect.' });
      return;
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await dbStore.updateUser(req.user._id, { password: hashed });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[Update Password Error]', err);
    res.status(500).json({ message: 'Failed to update password.' });
  }
}
