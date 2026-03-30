import express from "express";
import {
  AuthController,
  AuthControllers,
  create,
  deleteMyProfile,
  ForgotPasswordController,
  getAllUsers,
 
  
  getProfileById,
  login,
  register,
  updateMyProfile,
  updateProfileImage,
  updateStatus,
  updateUserStatus,
} from "./userControllere.js";
import authMiddleware from "../../middleware/auth.js";
import { uploadSingleImage } from "../../middleware/multer.js";

const router = express.Router();

router.post("/register", uploadSingleImage("profileImage"), register);
router.post("/login", login);
router.get("/",getAllUsers)
router.get('/:id',  getProfileById);
router.patch(
  '/:id/status',
  updateUserStatus
);



router
  .route("/profile")
  .get(authMiddleware, getProfileById)
  .patch(authMiddleware, updateMyProfile)
  .delete(authMiddleware, deleteMyProfile);

router.patch(
  "/profile/image",
  authMiddleware,
  uploadSingleImage("profileImage"),
  updateProfileImage
);



router.post(
  '/complaint', 
  authMiddleware, 
  uploadSingleImage('attachment'), // Multer looks for the 'attachment' key
  create
);


router.patch(
  '/complante/:id/status', 
  updateStatus
);

//
// URL: POST /api/v1/auth/change-password
router.post('/change-password',authMiddleware, AuthController.changePassword);
router.delete('/delete-account', authMiddleware,AuthControllers.deleteAccountCredentials);
router.post('/forgot-password', ForgotPasswordController.forgotPassword);
router.post('/reset-password', ForgotPasswordController.verifyAndReset);

export const userRoutes = router;