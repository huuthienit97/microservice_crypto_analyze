import { Request, Response } from 'express';
import { templateService } from '../services/template.service';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

export class TemplateController {
  /**
   * Get all templates
   */
  getTemplates = asyncHandler(async (req: Request, res: Response) => {
    const params = req.query;
    
    const result = await templateService.getTemplates(params);
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Templates retrieved successfully'
    };
    
    res.json(response);
  });

  /**
   * Get template by ID
   */
  getTemplateById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const template = await templateService.getTemplateById(id);
    
    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }
    
    const response: ApiResponse = {
      success: true,
      data: template,
      message: 'Template retrieved successfully'
    };
    
    return res.json(response);
  });

  /**
   * Create new template
   */
  createTemplate = asyncHandler(async (req: Request, res: Response) => {
    const templateData = req.body;
    
    const template = await templateService.createTemplate(templateData);
    
    logger.info('Template created via API', { 
      templateId: template.id, 
      name: template.name 
    });
    
    const response: ApiResponse = {
      success: true,
      data: template,
      message: 'Template created successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Update template
   */
  updateTemplate = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const templateData = req.body;
    
    const template = await templateService.updateTemplate(id, templateData);
    
    logger.info('Template updated via API', { 
      templateId: id, 
      updatedFields: Object.keys(templateData) 
    });
    
    const response: ApiResponse = {
      success: true,
      data: template,
      message: 'Template updated successfully'
    };
    
    res.json(response);
  });

  /**
   * Delete template
   */
  deleteTemplate = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    await templateService.deleteTemplate(id);
    
    logger.info('Template deleted via API', { templateId: id });
    
    const response: ApiResponse = {
      success: true,
      message: 'Template deleted successfully'
    };
    
    res.json(response);
  });

  /**
   * Render template
   */
  renderTemplate = asyncHandler(async (req: Request, res: Response) => {
    const renderData = req.body;
    
    const result = await templateService.renderTemplate(renderData);
    
    logger.info('Template rendered via API', { 
      templateName: renderData.template_name 
    });
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Template rendered successfully'
    };
    
    res.json(response);
  });

  /**
   * Preload templates
   */
  preloadTemplates = asyncHandler(async (req: Request, res: Response) => {
    await templateService.preloadTemplates();
    
    logger.info('Templates preloaded via API');
    
    const response: ApiResponse = {
      success: true,
      message: 'Templates preloaded successfully'
    };
    
    res.json(response);
  });
}

export const templateController = new TemplateController();
