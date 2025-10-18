import { Router } from 'express';
import { templateController } from '../controllers/template.controller';
import { validate, validateUUID } from '../middleware/validation.middleware';
import { 
  createTemplateSchema, 
  updateTemplateSchema,
  templateQuerySchema,
  templateRenderSchema
} from '../middleware/validation.middleware';

const router = Router();

// Template CRUD routes
router.get('/', 
  validate(templateQuerySchema, 'query'),
  templateController.getTemplates
);

router.get('/:id', 
  validateUUID('id'),
  templateController.getTemplateById
);

router.post('/', 
  validate(createTemplateSchema, 'body'),
  templateController.createTemplate
);

router.put('/:id', 
  validateUUID('id'),
  validate(updateTemplateSchema, 'body'),
  templateController.updateTemplate
);

router.delete('/:id', 
  validateUUID('id'),
  templateController.deleteTemplate
);

// Template operations
router.post('/render', 
  validate(templateRenderSchema, 'body'),
  templateController.renderTemplate
);

router.post('/preload', 
  templateController.preloadTemplates
);

export default router;
