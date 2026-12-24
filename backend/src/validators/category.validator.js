import { z } from "zod";

// Validate category creation
export const createCategorySchema = z.object({
    body: z.object({
        name: z.string({ error: "Name is required" }).trim().min(2).max(120),

        description: z.string().trim().nullable().optional(),

        parentCategoryId: z.string().uuid().nullable().optional(),
    }),
});

// Validate category updates
export const updateCategorySchema = z.object({
    params: z.object({
        categoryId: z.string().uuid(),
    }),

    body: z.object({
        name: z.string().trim().min(2).max(120).optional(),

        description: z.string().trim().nullable().optional(),

        parentCategoryId: z.string().uuid().nullable().optional(),
    }).refine(
        (data) => Object.values(data).some((val) => val !== undefined),
        {
            message: "At least one field must be provided",
        }
    ),
});

// Validate category ID parameters
export const categoryIdSchema = z.object({
    params: z.object({
        categoryId: z.string().uuid(),
    }),
});

// Validate category listing filters
export const listCategoriesSchema = z.object({
    query: z.object({
        isActive: z.enum(["true", "false"]).optional(),
    }),
});


// Validate category activation/deactivation.
export const updateCategoryStatusSchema = z.object({
  params: z.object({
    categoryId: z.string().uuid(),
  }),
  body: z.object({
    isActive: z.boolean(),
  }),
});