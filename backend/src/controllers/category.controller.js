import { create } from 'domain';
import { createCategory, listCategories, updateCategory, updateCategoryStatus} from '../services/category.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

//create a category
export const createCategoryController = async (req, res, next) =>{
    try {
        const category = await createCategory(req.validated.body);

        res.status(201).json(
            ApiResponse.success(
                "Category created successfully",
                category,
                201
            )
        );
    } catch (error) {
        next(error)
    }
    
};

//list categories
export const listCategoriesController = async (req, res, next) =>{
    try {
        const categories = await listCategories(req.validated.query);
        res.status(200).json(
            ApiResponse.success(
                "Categories retrived successfully",
                categories
            )
        );
    } catch (error) {
        next(error);
    }
};

//update category details
export const updateCategoryController = async (req, res, next) => {
    try {
        const category = await updateCategory(
            req.validated.params.categoryId,
            req.validated.body
        );
        
        res.status(200).json(
            ApiResponse.success(
                "Category updated successfully",
                category
            )
        );

    } catch (error) {
        next(error)
    }
};


//Activate or deactivate a category
export const updateCategoryStatusController = async (req, res, next) =>{
    try {
        const category = await updateCategoryStatus(
            req.validated.params.categoryId,
            req.validated.body.isActive
        );

        res.status(200).json(
            ApiResponse.success(
                `Category ${category.isActive ? "activated" : "deactivated"} successfully`,
                category
            )
        );
    } catch (error) {
        next(error);
    }
}


