import { Router } from 'express'

import  { getCurrentCustomer, login, logout, register,refresh, verifyEmail,resendVerification, googleAuth, linkGoogle,forgotPassword, resetPassword}  from '../controllers/auth.controller.js';
import { googleAuthSchema, loginSchema, resendVerificationSchema, verifyEmailSchema } from '../validators/auth.validator.js';
import { validate } from '../middleware/validate.middleware.js';
import { registerSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator.js';
import { authenticateCustomer } from '../middleware/auth.middleware.js';
const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout',logout);
router.post('/verify-email', validate(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', validate(resendVerificationSchema), resendVerification);
router.post('/google', validate(googleAuthSchema),googleAuth);
router.post('/google/link',authenticateCustomer,validate(googleAuthSchema),linkGoogle);
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  resetPassword
);

router.get('/me', authenticateCustomer, getCurrentCustomer)

export default router;

