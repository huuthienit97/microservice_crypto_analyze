import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { validate, validateUUID, userQuerySchema } from '../middleware/validation.middleware';
import { 
  createUserSchema, 
  updateUserSchema 
} from '../middleware/validation.middleware';

const router = Router();

// Internal routes (for auth-service)
router.post('/internal/create', 
  userController.createUserInternal
);

// User routes
router.post('/', 
  validate(createUserSchema, 'body'),
  userController.createUser
);

router.get('/', 
  validate(userQuerySchema, 'query'),
  userController.getUsers
);

router.get('/stats', 
  userController.getUserStats
);

router.get('/email/:email', 
  userController.getUserByEmail
);

router.get('/:id', 
  validateUUID('id'),
  userController.getUserById
);

router.put('/:id', 
  validateUUID('id'),
  validate(updateUserSchema, 'body'),
  userController.updateUser
);

router.delete('/:id', 
  validateUUID('id'),
  userController.deleteUser
);

export default router;
