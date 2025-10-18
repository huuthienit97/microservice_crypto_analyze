import { Router } from 'express';
import {
  listPermissions,
  getPermission,
  createPermission,
  updatePermission,
  deletePermission,
  getPermissionsByResource
} from '../controllers/permission.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/permission.middleware';

const router = Router();

// All permission management routes require authentication and rbac:admin permission
router.use(authenticateToken);
router.use(requirePermission('rbac:admin'));

// Permission CRUD operations
router.get('/', listPermissions);
router.get('/:id', getPermission);
router.post('/', createPermission);
router.put('/:id', updatePermission);
router.delete('/:id', deletePermission);

// Resource-based permission queries
router.get('/resource/:resource', getPermissionsByResource);

export default router;
