import { Router } from 'express'

import { getCurrentCustomer, login, logout, register,refresh, verifyEmail,resendVerification, googleAuth, linkGoogle,forgotPassword, resetPassword}  from '../controllers/auth.controller.js';
import { googleAuthSchema, loginSchema, resendVerificationSchema, verifyEmailSchema } from '../validators/auth.validator.js';
import { validate } from '../middleware/validate.middleware.js';
import { registerSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator.js';
import { authenticateCustomer } from '../middleware/auth.middleware.js';
import { 
  authRateLimiter,
  loginRateLimiter,
  emailRateLimiter,
} from '../middleware/rate-limit.middleware.js';
import { validateOrigin } from '../middleware/validate-origin.middleware.js';

const router = Router();

router.post('/register', 
  authRateLimiter,
  validate(registerSchema), 
  register
);

router.post('/login',
  loginRateLimiter,
  validate(loginSchema), 
  login
);

router.post('/refresh', 
  authRateLimiter,
  validateOrigin,
  refresh
);

router.post('/logout',
  authRateLimiter,
  validateOrigin,
  authenticateCustomer,
  logout
);

router.post('/verify-email',
  emailRateLimiter, 
  validate(verifyEmailSchema), 
  verifyEmail
);

router.post('/resend-verification',
  emailRateLimiter, 
  validate(resendVerificationSchema), 
  resendVerification
);

router.post('/google', 
  authRateLimiter,
  validate(googleAuthSchema),
  googleAuth
);

router.post('/google/link',authRateLimiter,authenticateCustomer,validate(googleAuthSchema),linkGoogle);
router.post(
  "/forgot-password",
  emailRateLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  emailRateLimiter,
  validate(resetPasswordSchema),
  resetPassword
);

router.get('/me', 
  authenticateCustomer, 
  getCurrentCustomer
);

export default router;

