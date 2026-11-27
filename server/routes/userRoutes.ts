import { Router } from 'express';
import { listUsers, createUserMember } from '../controllers/userController.ts';
import { protect } from '../middleware/auth.ts';

const router = Router();

router.use(protect);
router.get('/', listUsers);
router.post('/', createUserMember);

export default router;
