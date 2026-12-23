import { loginAdmin } from "../services/admin-auth.services.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { env } from "../config/env.js";
import { refreshAdminSession,logoutAdmin} from "../services/admin-auth.services.js";

export const adminLogin = async (req, res, next) => {
    try {
        const result = await loginAdmin(req.validated.body);

        //store refresh token in Http-only cookie
        res.cookie(
            "house_of_bore_admin_refresh", 
            result.refreshToken,
            {
                httpOnly: true,
                secure: env.NODE_ENV === "production",
                sameSite: "lax",
                path: "api/admin/auth",
                maxAge: 
                    env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
            });
        
            return res.status(200).json(
                ApiResponse.success(
                    "Admin login successful",
                    {
                        admin: result.admin,
                        accessToken: result.accessToken,
                    }
                ),
            );

    } catch (error) {
        next(error);
    }
}

export const refreshAdmin = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.house_of_bore_admin_refresh;

        const result = await refreshAdminSession(refreshToken);

        //replace the old refresh cookie with new one
        res.cookie("house_of_bore_admin_refresh", result.refreshToken, {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/admin/auth",
            maxAge:
                env.JWT_REFRESH_EXPIRES_IN_DAYS *
                24 * 60 * 60 * 1000,
        });

        return res.status(200).json(
            ApiResponse.success(
                "Administrator session refreshed successfully",
                {
                    accessToken: result.accessToken,
                }
            )
        );

    } catch (error) {
         // Clear the cookie when the session is invalid or expired.
        if ([401, 403].includes(error.statusCode)) {
            res.clearCookie("house_of_bore_admin_refresh", {
                httpOnly: true,
                secure: env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/api/admin/auth",
            });
        }
        next(error)
    }
};

export const adminLogout = async (req, res, next) => {
    const refreshToken = req.cookies?.house_of_bore_admin_refresh;

    try {
        await logoutAdmin(refreshToken);
    } catch (error) {
        return next(error);
    } finally {
        res.clearCookie("house_of_bore_admin_refresh", {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/admin/auth",
        });
    }

    return res.status(200).json(
        ApiResponse.success("Administrator logged out successfully")
    );
};