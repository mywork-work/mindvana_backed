// modules/message/message.controller.js

import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync.js";
import {
  sendMessageToUser,
  getUserChatListService,
  updateUserOfflineStatus,
  updateUserOnlineStatus,
  saveFcmTokenService,
} from "./messageServices.js";
import sendResponse from "../../../shared/sendResponse.js";

/**
 * Send message controller
 */
const sendMessage = catchAsync(async (req, res) => {
  const { message, receiverId } = req.body;
  const senderId = req.user.id;

  if (!receiverId ) {
    return res.status(400).json({
      error: "Receiver ID and message are required",
    });
  }

 const imageUrls = req.files
  ? req.files.map(
      (file) => `${req.protocol}://${req.get('host')}/uploads/${file.filename}`
    )
  : [];


  const result = await sendMessageToUser(
    senderId,
    receiverId,
    message,
    imageUrls
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Message sent successfully",
    data: result,
  });
});

/**
 * Get user chat list controller
 */
const getUserChatList = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const chatList = await getUserChatListService(userId);

  return res.status(httpStatus.OK).json({
    success: true,
    message: "Chat list fetched successfully",
    chatList,
  });
});

/**
 * Update user offline status
 */
const updateOffStalineStatus = catchAsync(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "User ID is missing from token",
    });
  }

  await updateUserOfflineStatus(userId);

  return res.status(httpStatus.OK).json({
    success: true,
    message: "User status updated to offline",
  });
});

/**
 * Update user online status
 */
const updateOnlineStatus = catchAsync(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "User ID is missing from token",
    });
  }

  await updateUserOnlineStatus(userId);

  return res.status(httpStatus.OK).json({
    success: true,
    message: "User status updated to online",
  });
});

/**
 * Save FCM token controller
 */
const saveFcmToken = catchAsync(async (req, res) => {
  const { fcmToken } = req.body;
  const userId = req.user?.id;

  if (!fcmToken) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "FCM token is required.",
    });
  }

  await saveFcmTokenService(userId, fcmToken);

  return res.status(httpStatus.OK).json({
    success: true,
    message: "FCM token saved successfully.",
  });
});

export const MessageController = {
  sendMessage,
  getUserChatList,
  updateOnlineStatus,
  updateOffStalineStatus,
  saveFcmToken,
};
