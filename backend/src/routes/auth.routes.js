import { Router } from 'express'

import  { getCurrentCustomer, login, logout, register,refresh, verifyEmail,resendVerification}  from '../controllers/auth.controller.js';
import { loginSchema, resendVerificationSchema, verifyEmailSchema } from '../validators/auth.validator.js';
import { validate } from '../middleware/validate.middleware.js';
import { registerSchema } from '../validators/auth.validator.js';
import { authenticateCustomer } from '../middleware/auth.middleware.js';
const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout',logout);
router.post('/verify-email', validate(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', validate(resendVerificationSchema), resendVerification);

router.get('/me', authenticateCustomer, getCurrentCustomer)

export default router;

