import { Router } from 'express';
import { preferencesController } from '../controllers/preferences.controller';
import { validate, validateUUID } from '../middleware/validation.middleware';
import { 
  updatePreferencesSchema, 
  updateSettingsSchema 
} from '../middleware/validation.middleware';

const router = Router();

// Preferences routes
router.get('/:id/preferences', 
  validateUUID('id'),
  preferencesController.getPreferences
);

router.put('/:id/preferences', 
  validateUUID('id'),
  validate(updatePreferencesSchema, 'body'),
  preferencesController.updatePreferences
);

router.get('/:id/settings', 
  validateUUID('id'),
  preferencesController.getSettings
);

router.put('/:id/settings', 
  validateUUID('id'),
  validate(updateSettingsSchema, 'body'),
  preferencesController.updateSettings
);

export default router;
