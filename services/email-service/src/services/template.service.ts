import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { templateEngine } from '../utils/templateEngine';
import { 
  EmailTemplate, 
  CreateEmailTemplateRequest, 
  UpdateEmailTemplateRequest,
  TemplateRenderRequest,
  TemplateRenderResponse,
  TemplateQueryParams,
  PaginatedResponse 
} from '../types';
import { AppError, handleDatabaseError } from '../middleware/errorHandler.middleware';

export class TemplateService {
  /**
   * Get template by name
   */
  async getTemplateByName(name: string): Promise<EmailTemplate | null> {
    try {
      const query = `
        SELECT id, name, subject, html_content, text_content, variables, is_active, created_at, updated_at
        FROM email_templates 
        WHERE name = $1 AND is_active = true
      `;
      
      const result = await db.query(query, [name]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get template by name', { error: error.message, name });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Get template by ID
   */
  async getTemplateById(id: string): Promise<EmailTemplate | null> {
    try {
      const query = `
        SELECT id, name, subject, html_content, text_content, variables, is_active, created_at, updated_at
        FROM email_templates 
        WHERE id = $1
      `;
      
      const result = await db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get template by ID', { error: error.message, id });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Create new template
   */
  async createTemplate(templateData: CreateEmailTemplateRequest): Promise<EmailTemplate> {
    try {
      // Check if template name already exists
      const existingTemplate = await this.getTemplateByName(templateData.name);
      if (existingTemplate) {
        throw new AppError('Template with this name already exists', 409);
      }

      const query = `
        INSERT INTO email_templates (name, subject, html_content, text_content, variables)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, subject, html_content, text_content, variables, is_active, created_at, updated_at
      `;
      
      const result = await db.query(query, [
        templateData.name,
        templateData.subject,
        templateData.html_content,
        templateData.text_content || null,
        templateData.variables ? JSON.stringify(templateData.variables) : null
      ]);

      const template = result.rows[0];
      
      // Compile template for caching
      templateEngine.compileTemplate(template.name, template.html_content);
      
      logger.info('Template created successfully', { templateId: template.id, name: template.name });
      
      return template;
    } catch (error: any) {
      logger.error('Failed to create template', { error: error.message, templateData });
      throw error;
    }
  }

  /**
   * Update template
   */
  async updateTemplate(id: string, templateData: UpdateEmailTemplateRequest): Promise<EmailTemplate> {
    try {
      // Check if template exists
      const existingTemplate = await this.getTemplateById(id);
      if (!existingTemplate) {
        throw new AppError('Template not found', 404);
      }

      // Check if new name conflicts with existing template
      if (templateData.name && templateData.name !== existingTemplate.name) {
        const nameConflict = await this.getTemplateByName(templateData.name);
        if (nameConflict) {
          throw new AppError('Template with this name already exists', 409);
        }
      }

      // Build dynamic query
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (templateData.name !== undefined) {
        updateFields.push(`name = $${paramCount++}`);
        values.push(templateData.name);
      }
      if (templateData.subject !== undefined) {
        updateFields.push(`subject = $${paramCount++}`);
        values.push(templateData.subject);
      }
      if (templateData.html_content !== undefined) {
        updateFields.push(`html_content = $${paramCount++}`);
        values.push(templateData.html_content);
      }
      if (templateData.text_content !== undefined) {
        updateFields.push(`text_content = $${paramCount++}`);
        values.push(templateData.text_content);
      }
      if (templateData.variables !== undefined) {
        updateFields.push(`variables = $${paramCount++}`);
        values.push(templateData.variables ? JSON.stringify(templateData.variables) : null);
      }
      if (templateData.is_active !== undefined) {
        updateFields.push(`is_active = $${paramCount++}`);
        values.push(templateData.is_active);
      }

      if (updateFields.length === 0) {
        throw new AppError('No fields to update', 400);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const query = `
        UPDATE email_templates 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, name, subject, html_content, text_content, variables, is_active, created_at, updated_at
      `;

      const result = await db.query(query, values);
      const template = result.rows[0];

      // Recompile template if content changed
      if (templateData.html_content !== undefined) {
        templateEngine.compileTemplate(template.name, template.html_content);
      }

      logger.info('Template updated successfully', { templateId: id, updatedFields: Object.keys(templateData) });
      
      return template;
    } catch (error: any) {
      logger.error('Failed to update template', { error: error.message, templateId: id });
      throw error;
    }
  }

  /**
   * Delete template
   */
  async deleteTemplate(id: string): Promise<void> {
    try {
      // Check if template exists
      const existingTemplate = await this.getTemplateById(id);
      if (!existingTemplate) {
        throw new AppError('Template not found', 404);
      }

      const query = `DELETE FROM email_templates WHERE id = $1`;
      await db.query(query, [id]);

      // Remove from cache
      templateEngine.clearCache();

      logger.info('Template deleted successfully', { templateId: id });
    } catch (error: any) {
      logger.error('Failed to delete template', { error: error.message, templateId: id });
      throw error;
    }
  }

  /**
   * Get all templates with pagination
   */
  async getTemplates(params: TemplateQueryParams): Promise<PaginatedResponse<EmailTemplate>> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;
      const offset = (page - 1) * limit;

      // Build WHERE clause
      const whereConditions: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (params.search) {
        whereConditions.push(`(name ILIKE $${paramCount} OR subject ILIKE $${paramCount})`);
        values.push(`%${params.search}%`);
        paramCount++;
      }

      if (params.is_active !== undefined) {
        whereConditions.push(`is_active = $${paramCount}`);
        values.push(params.is_active);
        paramCount++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Build ORDER BY clause
      const sortBy = params.sort_by || 'created_at';
      const sortOrder = params.sort_order || 'desc';
      const orderBy = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM email_templates
        ${whereClause}
      `;
      
      const countResult = await db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Get templates
      const templatesQuery = `
        SELECT id, name, subject, html_content, text_content, variables, is_active, created_at, updated_at
        FROM email_templates
        ${whereClause}
        ${orderBy}
        LIMIT $${paramCount} OFFSET $${paramCount + 1}
      `;

      const templatesResult = await db.query(templatesQuery, [...values, limit, offset]);
      const totalPages = Math.ceil(total / limit);

      return {
        data: templatesResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };
    } catch (error: any) {
      logger.error('Failed to get templates', { error: error.message, params });
      throw error;
    }
  }

  /**
   * Render template with variables
   */
  async renderTemplate(renderRequest: TemplateRenderRequest): Promise<TemplateRenderResponse> {
    try {
      const template = await this.getTemplateByName(renderRequest.template_name);
      if (!template) {
        throw new AppError('Template not found', 404);
      }

      // Render subject
      const renderedSubject = templateEngine.renderFromString(template.subject, renderRequest.variables);
      
      // Render HTML content
      const renderedHtml = templateEngine.renderTemplate(template.name, renderRequest.variables);
      
      // Render text content if available
      let renderedText: string | undefined;
      if (template.text_content) {
        renderedText = templateEngine.renderFromString(template.text_content, renderRequest.variables);
      }

      logger.info('Template rendered successfully', { 
        templateName: renderRequest.template_name, 
        variables: Object.keys(renderRequest.variables) 
      });

      return {
        subject: renderedSubject,
        html: renderedHtml,
        text: renderedText
      };
    } catch (error: any) {
      logger.error('Failed to render template', { 
        error: error.message, 
        templateName: renderRequest.template_name 
      });
      throw error;
    }
  }

  /**
   * Preload all active templates
   */
  async preloadTemplates(): Promise<void> {
    try {
      const query = `
        SELECT name, html_content 
        FROM email_templates 
        WHERE is_active = true
      `;
      
      const result = await db.query(query);
      
      for (const template of result.rows) {
        templateEngine.compileTemplate(template.name, template.html_content);
      }

      logger.info('Templates preloaded successfully', { count: result.rows.length });
    } catch (error: any) {
      logger.error('Failed to preload templates', { error: error.message });
      throw error;
    }
  }
}

export const templateService = new TemplateService();
