import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

const generateSlug = (name) => {
    return name
        .toLowerCase()
        .trim()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
};

export const createCategory = async ({
    name,
    description,
    parentCategoryId,
}) => {
    const slug = generateSlug(name);

    if (!slug) {
        throw new AppError(
            "Category name must contain valid characters",
            400
        );
    }

    if (parentCategoryId) {
        const parentCategory = await prisma.category.findUnique({
            where: {
                categoryId: parentCategoryId,
            },
            select: {
                categoryId: true,
                isActive: true,
            },
        });

        if (!parentCategory) {
            throw new AppError("Parent category not found", 404);
        }

        if (!parentCategory.isActive) {
            throw new AppError(
                "Cannot create a subcategory under an inactive category",
                400
            );
        }
    }

    try {
        const category = await prisma.category.create({
            data: {
                name,
                slug,
                description: description ?? null,
                parentCategoryId: parentCategoryId ?? null,
            },
            select: {
                categoryId: true,
                name: true,
                slug: true,
                description: true,
                isActive: true,
                parentCategoryId: true,
                createdAt: true,
            },
        });

        return category;
    } catch (error) {
        if (error?.code === "P2002") {
            throw new AppError(
                "A category with this name or slug already exists",
                409
            );
        }
        throw error;
    }
};


export const listCategories = async ({ isActive } = {}) => {
    // Build the filtering conditions.
    const where = {};

    if (isActive !== undefined) {
        where.isActive = isActive === "true";
    }

    // Retrieve categories from the database.
    const categories = await prisma.category.findMany({
        where,
        orderBy: {
            name: "asc",
        },
        select: {
            categoryId: true,
            name: true,
            slug: true,
            description: true,
            parentCategoryId: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
        },
    });

    // Create a lookup map for efficient hierarchy construction.
    const categoryMap = new Map();

    categories.forEach((category) => {
        categoryMap.set(category.categoryId, {
            ...category,
            children: [],
        });
    });

    // Build the category hierarchy.
    const rootCategories = [];

    categoryMap.forEach((category) => {
        if (category.parentCategoryId === null) {
            rootCategories.push(category);
            return;
        }

        const parent = categoryMap.get(category.parentCategoryId);

        if (parent) {
            parent.children.push(category);
        }
    });

    return rootCategories;
};


// Update an existing category.
export const updateCategory = async (categoryId, data) => {
  const existingCategory = await prisma.category.findUnique({
    where: { categoryId },
    select: {
      categoryId: true,
      parentCategoryId: true,
    },
  });

  if (!existingCategory) {
    throw new AppError("Category not found", 404);
  }

  const updateData = {};

  // Update the name and regenerate its slug when supplied.
  if (data.name !== undefined) {
    const slug = generateSlug(data.name);

    if (!slug) {
      throw new AppError(
        "Category name must contain valid characters",
        400
      );
    }

    updateData.name = data.name;
    updateData.slug = slug;
  }

  if (data.description !== undefined) {
    updateData.description = data.description;
  }

  // Update the parent category when supplied.
  if (data.parentCategoryId !== undefined) {
    const newParentId = data.parentCategoryId;

    if (newParentId !== null) {
      // A category cannot be its own parent.
      if (newParentId === categoryId) {
        throw new AppError(
          "A category cannot be its own parent",
          400
        );
      }

      const parentCategory = await prisma.category.findUnique({
        where: { categoryId: newParentId },
        select: {
          categoryId: true,
          isActive: true,
        },
      });

      if (!parentCategory) {
        throw new AppError("Parent category not found", 404);
      }

      if (!parentCategory.isActive) {
        throw new AppError(
          "Cannot assign an inactive category as a parent",
          400
        );
      }

      // Check whether the proposed parent is a descendant
      // of the category being updated.
      const categories = await prisma.category.findMany({
        select: {
          categoryId: true,
          parentCategoryId: true,
        },
      });

      const categoryMap = new Map(
        categories.map((category) => [
          category.categoryId,
          category.parentCategoryId,
        ])
      );

      const visited = new Set();
      let currentParentId = newParentId;

      while (currentParentId !== null) {
        if (currentParentId === categoryId) {
          throw new AppError(
            "This change would create a circular category relationship",
            400
          );
        }

        if (visited.has(currentParentId)) break;
        visited.add(currentParentId);

        currentParentId = categoryMap.get(currentParentId) ?? null;
      }
    }

    updateData.parentCategoryId = newParentId;
  }

  try {
    return await prisma.category.update({
      where: { categoryId },
      data: updateData,
      select: {
        categoryId: true,
        name: true,
        slug: true,
        description: true,
        parentCategoryId: true,
        isActive: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    if (error?.code === "P2002") {
      throw new AppError(
        "A category with this name or slug already exists",
        409
      );
    }
    throw error;
  }
};


// Activate or deactivate a category
export const updateCategoryStatus = async (categoryId, isActive) => {
    const category = await prisma.category.findUnique({
        where: {
            categoryId,
        },
        select: {
            categoryId: true,
            isActive: true,
            parentCategoryId: true,
        },
    });

    if (!category) {
        throw new AppError("Category not found", 404);
    }

    // Prevent activating a subcategory whose parent is inactive
    if (isActive && category.parentCategoryId) {
        const parentCategory = await prisma.category.findUnique({
            where: {
                categoryId: category.parentCategoryId,
            },
            select: {
                isActive: true,
            },
        });

        if (parentCategory && !parentCategory.isActive) {
            throw new AppError(
                "Activate the parent category before activating this subcategory",
                400
            );
        }
    }

    // Prevent deactivating a category that has active children
    if (!isActive) {
        const activeChildren = await prisma.category.count({
            where: {
                parentCategoryId: categoryId,
                isActive: true,
            },
        });

        if (activeChildren > 0) {
            throw new AppError(
                "Deactivate active subcategories before deactivating this category",
                400
            );
        }
    }

    return prisma.category.update({
        where: { categoryId },
        data: { isActive },
        select: {
            categoryId: true,
            name: true,
            slug: true,
            isActive: true,
            updatedAt: true,
        },
    });
};
