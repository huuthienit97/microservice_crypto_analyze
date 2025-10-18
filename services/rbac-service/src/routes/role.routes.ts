import { Router } from 'express';
import {
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  addPermissionToRole,
  removePermissionFromRole
} from '../controllers/role.controller';
import { authenticateToken, requireInternalService } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/permission.middleware';

const router = Router();

// Internal service endpoints (no authentication required)
router.get('/internal', 
  requireInternalService,
  listRoles
);

router.get('/internal/:id',
  requireInternalService,
  getRole
);

// All role management routes require authentication and rbac:admin permission
router.use(authenticateToken);
router.use(requirePermission('rbac:admin'));

// Role CRUD operations
router.get('/', listRoles);
router.get('/:id', getRole);
router.post('/', createRole);
router.put('/:id', updateRole);
router.delete('/:id', deleteRole);

// Role-permission management
router.post('/:id/permissions', addPermissionToRole);
router.delete('/:id/permissions/:permissionId', removePermissionFromRole);

export default router;
