import { loginCustomer, registerCustomer } from "../services/auth.service.js";
import { ApiResponse } from '../utils/ApiResponse.js';
import { env } from '../config/env.js'

export const register = async (req, res, next) =>{
    try{
        const result = await registerCustomer(req.validated.body);
        return res.status(201).json(ApiResponse.success(
            "Account created successfully. Please check your email to verify your account.",
            result.customer,
            201
        ));
    }catch (error){
        next(error);
    }
};

export const login = async (req, res, next) =>{
    try{
        const result = await loginCustomer(req.validated.body);
        const refreshCookieOptions = {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "api/auth",
            maxAge: env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 *60 * 60 * 1000,  
        };
        res.cookie(
           "house_of_bore_refresh",
           result.refreshToken,
           refreshCookieOptions
        );

        return res.status(200).json(ApiResponse.success("Login successful",{customer: result.customer, accessToken: result.accessToken},));
    }catch(error){
        next(error);
    }
};