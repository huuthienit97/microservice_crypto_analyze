export interface Role {
  id: string;
  name: string;
  description: string;
  created_at: Date;
}

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description: string;
  created_at: Date;
}

export interface UserRole {
  user_id: string;
  role_id: string;
  assigned_by: string;
  assigned_at: Date;
}

export interface RolePermission {
  role_id: string;
  permission_id: string;
}

export interface RoleWithPermissions extends Role {
  permissions: Permission[];
}

export interface CheckPermissionRequest {
  userId: string;
  permission: string;
}

export interface CheckPermissionResponse {
  hasPermission: boolean;
  matchedPermissions: string[];
  userId: string;
}

export interface AssignRoleRequest {
  userId: string;
  roleId: string;
  assignedBy: string;
}

export interface CreateRoleRequest {
  name: string;
  description: string;
  permissions?: string[];
}

export interface CreatePermissionRequest {
  name: string;
  resource: string;
  action: string;
  description: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface CacheStats {
  hits: number;
  misses: number;
  total: number;
  hitRate: number;
}
