import * as authService from "./auth.service.js";
import { Router } from "express";
const router = Router();

router.post("/signup", authService.signup);
router.post("/login", authService.login);
router.post("/signup/gmail", authService.signupWithGmail);
router.post("/login/gmail", authService.loginWithGmail);



export default router;
