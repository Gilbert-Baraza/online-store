import { Router } from 'express';
import { listCategoriesController } from '../controllers/category.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { listCategoriesSchema } from '../validators/category.validator.js';

const router = Router();

router.get(
  "/",
  validate(listCategoriesSchema),
  (req, res, next) => {
    req.validated.query.isActive = "true";
    next();
  },
  listCategoriesController
);

export default router;