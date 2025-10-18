import { Router } from 'express';
import { profileController } from '../controllers/profile.controller';
import { validate, validateUUID } from '../middleware/validation.middleware';
import { 
  createProfileSchema, 
  updateProfileSchema 
} from '../middleware/validation.middleware';

const router = Router();

// Profile routes - Sử dụng /api/profiles
router.post('/:id', 
  validateUUID('id'),
  validate(createProfileSchema, 'body'),
  profileController.createProfile
);

router.get('/:id', 
  validateUUID('id'),
  profileController.getProfile
);

router.get('/:id/with-user', 
  validateUUID('id'),
  profileController.getProfileWithUser
);

router.put('/:id', 
  validateUUID('id'),
  validate(updateProfileSchema, 'body'),
  profileController.updateProfile
);

router.delete('/:id', 
  validateUUID('id'),
  profileController.deleteProfile
);

export default router;
