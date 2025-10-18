-- Insert default roles
INSERT INTO roles (name, description) VALUES
('admin', 'Full system access with all permissions'),
('user', 'Basic user access with limited permissions'),
('moderator', 'Content moderation access with moderate permissions');

-- Insert default permissions by resource
INSERT INTO permissions (name, resource, action, description) VALUES
-- Users permissions
('users:read', 'users', 'read', 'Read user information'),
('users:write', 'users', 'write', 'Create and update users'),
('users:delete', 'users', 'delete', 'Delete users'),
('users:admin', 'users', 'admin', 'Full user management access'),

-- API permissions
('api:read', 'api', 'read', 'Read API data'),
('api:write', 'api', 'write', 'Create and update API data'),
('api:admin', 'api', 'admin', 'Full API management access'),

-- Dashboard permissions
('dashboard:read', 'dashboard', 'read', 'View dashboard'),
('dashboard:write', 'dashboard', 'write', 'Modify dashboard settings'),
('dashboard:admin', 'dashboard', 'admin', 'Full dashboard management access'),

-- RBAC permissions
('rbac:read', 'rbac', 'read', 'View roles and permissions'),
('rbac:write', 'rbac', 'write', 'Manage roles and permissions'),
('rbac:admin', 'rbac', 'admin', 'Full RBAC management access'),

-- Services permissions
('services:monitor', 'services', 'monitor', 'Monitor service health'),
('services:manage', 'services', 'manage', 'Manage service configurations');

-- Get role IDs for mapping
DO $$
DECLARE
    admin_role_id UUID;
    user_role_id UUID;
    moderator_role_id UUID;
BEGIN
    -- Get role IDs
    SELECT id INTO admin_role_id FROM roles WHERE name = 'admin';
    SELECT id INTO user_role_id FROM roles WHERE name = 'user';
    SELECT id INTO moderator_role_id FROM roles WHERE name = 'moderator';

    -- Admin gets all permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT admin_role_id, id FROM permissions;

    -- User gets basic permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT user_role_id, id FROM permissions 
    WHERE name IN (
        'users:read',
        'dashboard:read',
        'api:read'
    );

    -- Moderator gets moderate permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT moderator_role_id, id FROM permissions 
    WHERE name IN (
        'users:read',
        'users:write',
        'dashboard:read',
        'dashboard:write',
        'api:read',
        'api:write',
        'services:monitor'
    );
END $$;
