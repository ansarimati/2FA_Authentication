import express from "express";
import { disable2FA, enable2FA, login, register, setup2FA, verify2FAToken } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
const router = express.Router();


// public routes
router.post("/register", register);
router.post("/login", login);
router.post("/verify-2fa", verify2FAToken);

// private routes
router.post("/setup-2fa", protect, setup2FA);
router.post("/enable-2fa", protect, enable2FA);
router.post("/disable-2fa", protect, disable2FA);

export default router;