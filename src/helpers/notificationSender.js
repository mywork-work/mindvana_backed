import admin from "./firebase.js";

/**
 * Sends a push notification to a specific device.
 * @param {string} fcmToken - The FCM token of the device to send the notification to.
 * @param {string} title - The title of the notification.
 * @param {string} body - The body of the notification message.
 * @param {object} [data] - Optional data payload to send with the notification.
 */
export const sendNotification = async (fcmToken, title, body, data) => {
  if (!fcmToken) {
    console.log("No FCM token provided for notification.");
    return;
  }

  const message = {
    token: fcmToken,
    notification: {
      title,
      body,
    },
    data: data || {},
  };

  try {
    const response = await admin.messaging().send(message);
    console.log("Successfully sent message:", response);
  } catch (error) {
    console.error("Error sending message:", error);
    // Here you might want to handle certain errors, like unregistering invalid tokens
    if (
      error.code === "messaging/invalid-registration-token" ||
      error.code === "messaging/registration-token-not-registered"
    ) {
      // Potentially remove the invalid token from your database
      console.log(`Invalid FCM token: ${fcmToken}. Consider removing it.`);
    }
  }
};
