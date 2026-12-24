import { Router } from "express";

import {
  createCategoryController,
  listCategoriesController,
  updateCategoryController,
  updateCategoryStatusController,
} from "../controllers/category.controller.js";

import { authenticateAdmin } from "../middleware/admin-auth.middleware.js";
import { authorizeAdminRoles } from "../middleware/admin-role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

import {
  createCategorySchema,
  listCategoriesSchema,
  updateCategorySchema,
  updateCategoryStatusSchema,
} from "../validators/category.validator.js";

const router = Router();

router.use(authenticateAdmin);
router.use(authorizeAdminRoles("ADMIN"));

// Create a category.
router.post("/",
  validate(createCategorySchema),
  createCategoryController
);

// List all categories, including inactive ones.
router.get("/",
  validate(listCategoriesSchema),
  listCategoriesController
);

// Update category details.
router.patch("/:categoryId",
  validate(updateCategorySchema),
  updateCategoryController
);

// Activate or deactivate a category.
router.patch("/:categoryId/status",
  validate(updateCategoryStatusSchema),
  updateCategoryStatusController
);

export default router;