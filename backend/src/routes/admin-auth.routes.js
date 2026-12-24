import { Router } from "express";

import { adminLogin } from "../controllers/admin-auth.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { loginRateLimiter } from "../middleware/rate-limit.middleware.js";
import { adminLoginSchema } from "../validators/admin-auth.validator.js";
import { authenticateAdmin } from "../middleware/admin-auth.middleware.js";
import { refreshAdmin } from "../controllers/admin-auth.controller.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { validateOrigin } from "../middleware/validate-origin.middleware.js";
import { adminLogout } from "../controllers/admin-auth.controller.js";
import { authorizeAdminRoles } from "../middleware/admin-role.middleware.js";

const router = Router();

router.post('/login',
    loginRateLimiter,
    validate(adminLoginSchema),
    adminLogin
);

router.post('/refresh',
    loginRateLimiter,
    validateOrigin,
    refreshAdmin
);

router.post("/logout",
    loginRateLimiter,
    validateOrigin,
    adminLogout
);

//for test
router.get("/me", authenticateAdmin,authorizeAdminRoles("MANAGER"), (req, res) => {
    return res.status(200).json(
        ApiResponse.success(
            "Administrator authenticated successfully",
            req.admin
        )
    );
});

export default router;