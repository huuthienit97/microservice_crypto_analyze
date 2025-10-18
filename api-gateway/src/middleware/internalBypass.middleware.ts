import { Request, Response, NextFunction } from 'express';

export const bypassForInternalService = (req: Request, res: Response, next: NextFunction) => {
  // Check if this is an internal service request
  if (req.headers['x-internal-service']) {
    // Skip RBAC for internal service calls
    return next();
  }
  
  // For external requests, continue to RBAC middleware
  return next();
};
