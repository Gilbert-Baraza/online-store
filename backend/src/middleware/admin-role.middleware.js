import { nextTick } from "process";
import { AppError } from "../utils/AppError.js";
 export const authorizeAdminRoles = (...allowedRoles) =>{
    return (req, res, next) =>{

        //check if authenticated
        if(!req.admin){
            return next(
                new AppError("Authentication required",401)
            );
        }

        //check whether admin has the required role
        if(!allowedRoles.includes(req.admin.role)){
            return next(
                new AppError("You do not have permission to perform this action", 403)
            );
        }
        next();
    };
 }