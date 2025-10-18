import { Request, Response } from 'express';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { ApiResponse, UpdatePreferencesRequest, UpdateSettingsRequest } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

export class PreferencesController {
  /**
   * Get user preferences
   */
  getPreferences = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const query = 'SELECT * FROM user_preferences WHERE user_id = $1';
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Preferences not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: result.rows[0]
    };
    
    res.json(response);
  });

  /**
   * Update user preferences
   */
  updatePreferences = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const preferencesData: UpdatePreferencesRequest = req.body;
    
    // Check if preferences exist
    const checkQuery = 'SELECT id FROM user_preferences WHERE user_id = $1';
    const checkResult = await db.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      // Create new preferences
      const createQuery = `
        INSERT INTO user_preferences (user_id, language, theme, notifications_enabled, email_notifications, push_notifications)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;
      
      const result = await db.query(createQuery, [
        id,
        preferencesData.language || 'en',
        preferencesData.theme || 'light',
        preferencesData.notifications_enabled !== undefined ? preferencesData.notifications_enabled : true,
        preferencesData.email_notifications !== undefined ? preferencesData.email_notifications : true,
        preferencesData.push_notifications !== undefined ? preferencesData.push_notifications : true
      ]);
      
      const response: ApiResponse = {
        success: true,
        data: result.rows[0],
        message: 'Preferences created successfully'
      };
      
      res.status(201).json(response);
    } else {
      // Update existing preferences
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (preferencesData.language !== undefined) {
        updateFields.push(`language = $${paramCount++}`);
        values.push(preferencesData.language);
      }
      if (preferencesData.theme !== undefined) {
        updateFields.push(`theme = $${paramCount++}`);
        values.push(preferencesData.theme);
      }
      if (preferencesData.notifications_enabled !== undefined) {
        updateFields.push(`notifications_enabled = $${paramCount++}`);
        values.push(preferencesData.notifications_enabled);
      }
      if (preferencesData.email_notifications !== undefined) {
        updateFields.push(`email_notifications = $${paramCount++}`);
        values.push(preferencesData.email_notifications);
      }
      if (preferencesData.push_notifications !== undefined) {
        updateFields.push(`push_notifications = $${paramCount++}`);
        values.push(preferencesData.push_notifications);
      }

      if (updateFields.length === 0) {
        res.status(400).json({
          success: false,
          message: 'No fields to update'
        });
        return;
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const updateQuery = `
        UPDATE user_preferences 
        SET ${updateFields.join(', ')}
        WHERE user_id = $${paramCount}
        RETURNING *
      `;

      const result = await db.query(updateQuery, values);
      
      const response: ApiResponse = {
        success: true,
        data: result.rows[0],
        message: 'Preferences updated successfully'
      };
      
      res.json(response);
    }
    
    logger.info('Preferences updated via API', { userId: id, updatedFields: Object.keys(preferencesData) });
  });

  /**
   * Get user settings
   */
  getSettings = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const query = 'SELECT * FROM user_settings WHERE user_id = $1';
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Settings not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: result.rows[0]
    };
    
    res.json(response);
  });

  /**
   * Update user settings
   */
  updateSettings = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const settingsData: UpdateSettingsRequest = req.body;
    
    // Check if settings exist
    const checkQuery = 'SELECT id FROM user_settings WHERE user_id = $1';
    const checkResult = await db.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      // Create new settings
      const createQuery = `
        INSERT INTO user_settings (user_id, two_factor_enabled, session_timeout, privacy_level, data_sharing_enabled)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `;
      
      const result = await db.query(createQuery, [
        id,
        settingsData.two_factor_enabled || false,
        settingsData.session_timeout || 3600,
        settingsData.privacy_level || 'public',
        settingsData.data_sharing_enabled || false
      ]);
      
      const response: ApiResponse = {
        success: true,
        data: result.rows[0],
        message: 'Settings created successfully'
      };
      
      res.status(201).json(response);
    } else {
      // Update existing settings
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (settingsData.two_factor_enabled !== undefined) {
        updateFields.push(`two_factor_enabled = $${paramCount++}`);
        values.push(settingsData.two_factor_enabled);
      }
      if (settingsData.session_timeout !== undefined) {
        updateFields.push(`session_timeout = $${paramCount++}`);
        values.push(settingsData.session_timeout);
      }
      if (settingsData.privacy_level !== undefined) {
        updateFields.push(`privacy_level = $${paramCount++}`);
        values.push(settingsData.privacy_level);
      }
      if (settingsData.data_sharing_enabled !== undefined) {
        updateFields.push(`data_sharing_enabled = $${paramCount++}`);
        values.push(settingsData.data_sharing_enabled);
      }

      if (updateFields.length === 0) {
        res.status(400).json({
          success: false,
          message: 'No fields to update'
        });
        return;
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const updateQuery = `
        UPDATE user_settings 
        SET ${updateFields.join(', ')}
        WHERE user_id = $${paramCount}
        RETURNING *
      `;

      const result = await db.query(updateQuery, values);
      
      const response: ApiResponse = {
        success: true,
        data: result.rows[0],
        message: 'Settings updated successfully'
      };
      
      res.json(response);
    }
    
    logger.info('Settings updated via API', { userId: id, updatedFields: Object.keys(settingsData) });
  });
}

export const preferencesController = new PreferencesController();
