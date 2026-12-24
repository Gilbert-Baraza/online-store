import { 
    loginCustomer, 
    registerCustomer, 
    refreshCustomerSession, 
    logoutCustomer, 
    verifyCustomerEmail , 
    resendCustomerVerification,
    authenticateWithGoogle,
    linkGoogleAccount,
    requestPasswordReset,
    resetCustomerPassword
} from "../services/auth.service.js";

import { ApiResponse } from '../utils/ApiResponse.js';
import { env } from '../config/env.js'

export const register = async (req, res, next) =>{
    try{
        const result = await registerCustomer(req.validated.body);
        return res.status(201).json(
            ApiResponse.success(
                result.verificationEmailSent
                    ? "Account created successfully. Please check your email to verify your account."
                    : "Account created, but we could not send the verification email. Please use the resend verification endpoint after mail settings are fixed.",
                { ...result.customer, verificationEmailSent: result.verificationEmailSent },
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

        return res.status(200).json(
            ApiResponse.success(
                "Login successful",
                {customer: result.customer, accessToken: result.accessToken},
            )
        );
    }catch(error){
        next(error);
    }
};

export const refresh = async (req, res, next)=>{
    try {
        const refreshToken = req.cookies?.house_of_bore_refresh;

        const result = await refreshCustomerSession(refreshToken);
        res.cookie(
            "house_of_bore_refresh", 
            result.refreshToken,
            {
                httpOnly: true, 
                secure: env.NODE_ENV === "production",
                sameSite: "lax",
                path: "api/auth",
                maxAge: env.JWT_REFRESH_EXPIRES_IN_DAYS * 42 * 60 * 60 * 1000,
            }
        );

        return res.status(200).json(
            ApiResponse.success("Session refreshed successfully", {accessToken: result.accessToken,})
        );
        
    }catch(error){
        next(error);
    }
}

export const getCurrentCustomer = (req, res) =>{
    res.status(200).json(ApiResponse.success(
        "Customer profile retrieved successfully",
        req.customer
    ));
}

export const logout = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.house_of_bore_refresh;

        await logoutCustomer(refreshToken);

        res.clearCookie("house_of_bore_refresh",{
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "api/auth",
        });

        res.status(200).json(ApiResponse.success("Logged out successfully"));
    } catch (error) {
        next(error);
    }
};

export const verifyEmail = async (req, res, next) =>{
    try {
        const customer = await verifyCustomerEmail (req.validated.body.token);
        res.status(200).json(ApiResponse.success("Email verified successfully", customer));
    } catch (error) {
        next(error)
    }
};

export const resendVerification = async (req, res, next)=>{
    try {
        await resendCustomerVerification(req.validated.body.email);
        res.status(200).json(ApiResponse.success( "If the account exists and requires verification, a verification email will be sent."))
    } catch (error) {
        next(error);
    }
};

export const googleAuth = async (req, res, next) =>{
    try{
        const result = await authenticateWithGoogle(
            req.validated.body.idToken
        );
        res.cookie("house_of_bore_refresh", result.refreshToken, {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge:
                env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
        });

        res.status(200).json(
            ApiResponse.success(
                "Google authentication successful",
                {
                    customer: result.customer,
                    accessToken: result.accessToken,
                }
            ),
        )

    }catch(error){
        next(error)
    }
};

export const linkGoogle = async (req, res, next) =>{
    try {
        const result = await linkGoogleAccount(
            req.customer.customerId,
            req.validated.body.idToken
        );
        
        res.status(200).json(
            ApiResponse.success(
                result.alreadyLinked 
                ? "Google account already linked"
                : "Google account linked successfully"
            )
        );
    } catch (error) {
        next(error);
    }
};

export const forgotPassword = async (req, res, next) => {
  try {
    await requestPasswordReset(req.validated.body.email);

    res.status(200).json(
      ApiResponse.success(
        "If an account with that email exists and supports password authentication, a password reset link will be sent."
      )
    );
  } catch (error) {
    next(error);
  }
};


export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.validated.body;

    await resetCustomerPassword(token, password);

    res.status(200).json(
      ApiResponse.success(
        "Password reset successfully. Please log in using your new password."
      )
    );
  } catch (error) {
    next(error);
  }
};