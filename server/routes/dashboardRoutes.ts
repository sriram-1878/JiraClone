import { Router } from 'express';
import {
  getDashboardStats,
  getReports,
  listWorkspaces,
  createWorkspace,
  updateCurrentWorkspace,
} from '../controllers/dashboardController.ts';
import { protect } from '../middleware/auth.ts';

const router = Router();

router.use(protect);
router.get('/dashboard/stats', getDashboardStats);
router.get('/reports', getReports);
router.get('/workspaces', listWorkspaces);
router.post('/workspaces', createWorkspace);
router.put('/workspaces/current', updateCurrentWorkspace);

export default router;
