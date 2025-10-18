c-- Add email verification fields to auth_credentials table
ALTER TABLE auth_credentials 
ADD COLUMN email_verified BOOLEAN DEFAULT false,
ADD COLUMN email_verification_token VARCHAR(255),
ADD COLUMN email_verification_expires_at TIMESTAMP WITH TIME ZONE;

-- Create index for verification token
CREATE INDEX idx_auth_credentials_verification_token ON auth_credentials(email_verification_token);

-- Update existing users to have verified email (for development)
UPDATE auth_credentials SET email_verified = true WHERE email_verified IS NULL;
