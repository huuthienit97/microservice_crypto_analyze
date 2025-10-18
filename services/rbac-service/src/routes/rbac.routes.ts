import { Router } from 'express';
import { 
  checkPermission, 
  getUserRoles, 
  getUserPermissions, 
  assignRole, 
  removeRole,
  checkMultiplePermissions,
  invalidateUserCache
} from '../controllers/rbac.controller';
import { authenticateToken, requireInternalService, optionalAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/permission.middleware';

const router = Router();

// Permission checking endpoints (internal + external)
router.post('/check', 
  optionalAuth,
  checkPermission
);

router.post('/check-multiple',
  optionalAuth,
  checkMultiplePermissions
);

// Internal service endpoints (no authentication required)
router.post('/internal/check', 
  requireInternalService,
  checkPermission
);

router.post('/internal/check-multiple',
  requireInternalService,
  checkMultiplePermissions
);

router.post('/internal/users/:userId/roles',
  requireInternalService,
  assignRole
);

router.delete('/internal/users/:userId/roles/:roleId',
  requireInternalService,
  removeRole
);

router.get('/internal/users/:userId/roles',
  requireInternalService,
  getUserRoles
);

router.get('/internal/users/:userId/permissions',
  requireInternalService,
  getUserPermissions
);

// User role management (admin only)
router.get('/users/:userId/roles',
  authenticateToken,
  requirePermission('rbac:read'),
  getUserRoles
);

router.get('/users/:userId/permissions',
  authenticateToken,
  requirePermission('rbac:read'),
  getUserPermissions
);

router.post('/users/:userId/roles',
  authenticateToken,
  requirePermission('rbac:admin'),
  assignRole
);

router.delete('/users/:userId/roles/:roleId',
  authenticateToken,
  requirePermission('rbac:admin'),
  removeRole
);

// Cache management (admin only)
router.post('/users/:userId/invalidate-cache',
  authenticateToken,
  requirePermission('rbac:admin'),
  invalidateUserCache
);

export default router;
