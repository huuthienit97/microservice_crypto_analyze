import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { 
  UserProfile, 
  CreateProfileRequest, 
  UpdateProfileRequest 
} from '../types';
import { AppError } from '../middleware/errorHandler.middleware';

export class ProfileService {
  /**
   * Create user profile
   */
  async createProfile(userId: string, profileData: CreateProfileRequest): Promise<UserProfile> {
    try {
      // Check if profile already exists
      const existingProfile = await this.getProfileByUserId(userId);
      if (existingProfile) {
        throw new AppError('Profile already exists for this user', 409);
      }

      // Check if user exists
      const userCheckQuery = 'SELECT id FROM users WHERE id = $1';
      const userResult = await db.query(userCheckQuery, [userId]);
      if (userResult.rows.length === 0) {
        throw new AppError('User not found', 404);
      }

      const query = `
        INSERT INTO user_profiles (user_id, phone, address, city, country, date_of_birth, bio, timezone)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;
      
      const result = await db.query(query, [
        userId,
        profileData.phone,
        profileData.address,
        profileData.city,
        profileData.country,
        profileData.date_of_birth,
        profileData.bio,
        profileData.timezone || 'UTC'
      ]);

      const profile = result.rows[0];
      
      logger.info('Profile created successfully', { userId, profileId: profile.id });
      
      return profile;
    } catch (error: any) {
      logger.error('Failed to create profile', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Get profile by user ID
   */
  async getProfileByUserId(userId: string): Promise<UserProfile | null> {
    try {
      const query = `
        SELECT * FROM user_profiles 
        WHERE user_id = $1
      `;
      
      const result = await db.query(query, [userId]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get profile by user ID', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Get profile by profile ID
   */
  async getProfileById(profileId: string): Promise<UserProfile | null> {
    try {
      const query = `
        SELECT * FROM user_profiles 
        WHERE id = $1
      `;
      
      const result = await db.query(query, [profileId]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get profile by ID', { error: error.message, profileId });
      throw error;
    }
  }

  /**
   * Update profile
   */
  async updateProfile(userId: string, profileData: UpdateProfileRequest): Promise<UserProfile> {
    try {
      // Check if profile exists
      const existingProfile = await this.getProfileByUserId(userId);
      if (!existingProfile) {
        throw new AppError('Profile not found', 404);
      }

      // Build dynamic query
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (profileData.phone !== undefined) {
        updateFields.push(`phone = $${paramCount++}`);
        values.push(profileData.phone);
      }
      if (profileData.address !== undefined) {
        updateFields.push(`address = $${paramCount++}`);
        values.push(profileData.address);
      }
      if (profileData.city !== undefined) {
        updateFields.push(`city = $${paramCount++}`);
        values.push(profileData.city);
      }
      if (profileData.country !== undefined) {
        updateFields.push(`country = $${paramCount++}`);
        values.push(profileData.country);
      }
      if (profileData.date_of_birth !== undefined) {
        updateFields.push(`date_of_birth = $${paramCount++}`);
        values.push(profileData.date_of_birth);
      }
      if (profileData.bio !== undefined) {
        updateFields.push(`bio = $${paramCount++}`);
        values.push(profileData.bio);
      }
      if (profileData.timezone !== undefined) {
        updateFields.push(`timezone = $${paramCount++}`);
        values.push(profileData.timezone);
      }

      if (updateFields.length === 0) {
        throw new AppError('No fields to update', 400);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      const query = `
        UPDATE user_profiles 
        SET ${updateFields.join(', ')}
        WHERE user_id = $${paramCount}
        RETURNING *
      `;

      const result = await db.query(query, values);
      const profile = result.rows[0];

      logger.info('Profile updated successfully', { userId, updatedFields: Object.keys(profileData) });
      
      return profile;
    } catch (error: any) {
      logger.error('Failed to update profile', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Delete profile
   */
  async deleteProfile(userId: string): Promise<void> {
    try {
      // Check if profile exists
      const existingProfile = await this.getProfileByUserId(userId);
      if (!existingProfile) {
        throw new AppError('Profile not found', 404);
      }

      const query = 'DELETE FROM user_profiles WHERE user_id = $1';
      await db.query(query, [userId]);
      
      logger.info('Profile deleted successfully', { userId });
    } catch (error: any) {
      logger.error('Failed to delete profile', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Get profile with user information
   */
  async getProfileWithUser(userId: string): Promise<any> {
    try {
      const query = `
        SELECT 
          p.*,
          u.email,
          u.first_name,
          u.last_name,
          u.avatar_url,
          u.is_active,
          u.is_verified
        FROM user_profiles p
        JOIN users u ON p.user_id = u.id
        WHERE p.user_id = $1
      `;
      
      const result = await db.query(query, [userId]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get profile with user', { error: error.message, userId });
      throw error;
    }
  }
}

export const profileService = new ProfileService();
