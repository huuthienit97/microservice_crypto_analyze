import { Request, Response } from 'express';
import { profileService } from '../services/profile.service';
import { logger } from '../utils/logger';
import { ApiResponse, CreateProfileRequest, UpdateProfileRequest } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

export class ProfileController {
  /**
   * Create user profile
   */
  createProfile = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const profileData: CreateProfileRequest = req.body;
    
    const profile = await profileService.createProfile(id, profileData);
    
    logger.info('Profile created via API', { userId: id, profileId: profile.id });
    
    const response: ApiResponse = {
      success: true,
      data: profile,
      message: 'Profile created successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Get user profile
   */
  getProfile = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const profile = await profileService.getProfileByUserId(id);
    
    if (!profile) {
      res.status(404).json({
        success: false,
        message: 'Profile not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: profile
    };
    
    res.json(response);
  });

  /**
   * Get profile with user information
   */
  getProfileWithUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const profile = await profileService.getProfileWithUser(id);
    
    if (!profile) {
      res.status(404).json({
        success: false,
        message: 'Profile not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: profile
    };
    
    res.json(response);
  });

  /**
   * Update user profile
   */
  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const profileData: UpdateProfileRequest = req.body;
    
    const profile = await profileService.updateProfile(id, profileData);
    
    logger.info('Profile updated via API', { userId: id, updatedFields: Object.keys(profileData) });
    
    const response: ApiResponse = {
      success: true,
      data: profile,
      message: 'Profile updated successfully'
    };
    
    res.json(response);
  });

  /**
   * Delete user profile
   */
  deleteProfile = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    await profileService.deleteProfile(id);
    
    logger.info('Profile deleted via API', { userId: id });
    
    const response: ApiResponse = {
      success: true,
      message: 'Profile deleted successfully'
    };
    
    res.json(response);
  });
}

export const profileController = new ProfileController();
