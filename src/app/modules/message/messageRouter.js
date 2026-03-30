// modules/message/message.routes.js

import express from "express";
import { MessageController } from "./messageController.js";


import authMiddleware from "../../middleware/auth.js";
import { uploadMultipleImages } from "../../middleware/multer.js";

const router = express.Router();

router.post(
  "/send",
  authMiddleware,
  uploadMultipleImages("files", 10),
  MessageController.sendMessage
);

router.get(
  "/chat-list",
  authMiddleware,
  MessageController.getUserChatList
);

router.patch(
  "/offline",
  authMiddleware,
  MessageController.updateOffStalineStatus
);

router.patch(
  "/online",
  authMiddleware,
  MessageController.updateOnlineStatus
);

router.post(
  "/fcm-token",
  authMiddleware,
  MessageController.saveFcmToken
);

export const messageRoutes = router;
