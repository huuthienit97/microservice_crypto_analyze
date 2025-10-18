-- Add email permissions
INSERT INTO permissions (name, resource, action, description) VALUES
('emails:send', 'emails', 'send', 'Send emails'),
('emails:read', 'emails', 'read', 'Read email logs and queue status'),
('emails:admin', 'emails', 'admin', 'Manage email queue and settings');

-- Assign to roles
DO $$
DECLARE
    admin_role_id UUID;
    moderator_role_id UUID;
BEGIN
    SELECT id INTO admin_role_id FROM roles WHERE name = 'admin';
    SELECT id INTO moderator_role_id FROM roles WHERE name = 'moderator';
    
    -- Admin gets all email permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT admin_role_id, id FROM permissions WHERE resource = 'emails';
    
    -- Moderator gets send permission only
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT moderator_role_id, id FROM permissions WHERE name = 'emails:send';
END $$;
