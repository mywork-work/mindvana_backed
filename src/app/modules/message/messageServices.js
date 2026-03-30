import { PrismaClient } from "@prisma/client";
import { sendNotification } from "../../../helpers/notificationSender.js";
import admin from "../../../helpers/firebase.js";


const prisma = new PrismaClient();

export const startChatSession = async (studentId, facilitatorId, facilitatorRole) => {
  // Check if an active session already exists
  let session = await prisma.chatSession.findFirst({
    where: {
      studentId,
      facilitatorId,
      status: "ACTIVE",
    },
  });

  if (!session) {
    // Create new session
    session = await prisma.chatSession.create({
      data: {
        studentId,
        facilitatorId,
        facilitatorRole,
        status: "ACTIVE",
      },
    });
  }

  return session;
};

//end sessions 


const AUTO_CLOSE_MINUTES = 2;

export const lazyEndInactiveSessions = async () => {
  const now = new Date();

  // 1️⃣ Activate sessions that should start now
  await prisma.chatSession.updateMany({
    where: {
      status: "SCHEDULED",
      startTime: { lte: now },
      endTime: { gt: now }
    },
    data: {
      status: "ACTIVE",
      startedAt: now
    }
  });

  // 2️⃣ Mark sessions as MISSED if they ended without messages
  await prisma.chatSession.updateMany({
    where: {
      status: "SCHEDULED",
      endTime: { lt: now },
      totalMessages: 0
    },
    data: {
      status: "MISSED",
      comments: "Student or Mentor did not show up for the scheduled time."
    }
  });

  // 3️⃣ Complete inactive ACTIVE sessions
  const activeSessions = await prisma.chatSession.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { lastMessageAt: { lt: new Date(now.getTime() - AUTO_CLOSE_MINUTES * 60 * 1000) } },
        { lastMessageAt: null }
      ]
    }
  });

  for (const session of activeSessions) {
    await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        endedAt: now,
        comments: "Session closed due to inactivity"
      }
    });
  }
};



// /**
//  * Send message to user
//  */
// export const sendMessageToUser = async (
//   senderId,
//   receiverId,
//   message,
//   imageUrls
// ) => {
//   const sender = await prisma.user.findUnique({
//     where: { id: senderId },
//     select: { id: true, fullName: true },
//   });
// console.log(sender)
//   if (!sender) throw new Error("Sender not found!");

//   let conversation = await prisma.conversation.findFirst({
//     where: {
//       OR: [
//         { senderId, receiverId },
//         { senderId: receiverId, receiverId: senderId },
//       ],
//     },
//   });

//   if (!conversation) {
//     conversation = await prisma.conversation.create({
//       data: { senderId, receiverId },
//     });
//   }

//   // Save message in Prisma
//   const newMessage = await prisma.message.create({
//     data: {
//       senderId,
//       receiverId,
//       conversationId: conversation.id,
//       message,
//       images: imageUrls,
//       isDelivered: false,
//     },
//   });

//   // Store message in Firestore
//   const firestoreMessage = {
//     senderId: String(senderId),
//     senderName: sender.fullName,
//     message,
//     images: imageUrls,
//     receiverId: String(receiverId),
//     seen: false,
//     timestamp: admin.firestore.FieldValue.serverTimestamp(),
//   };

//   const chatRef = admin
//     .firestore()
//     .collection("chats")
//     .doc(String(conversation.id));

//   await chatRef.collection("messages").add(firestoreMessage);

//   // Send FCM Notification
//   const receiver = await prisma.user.findUnique({
//     where: { id: receiverId },
//     select: { fcmToken: true },
//   });
// await sendNotification(
//   receiver.fcmToken,
//   `${sender.fullName || "Someone"} sent you a message`,
//   message,
//   {
//     senderId: String(senderId),
//     senderName: String(sender.fullName || "Unknown"),
//     conversationId: String(conversation.id),
//   }
// );


//   return newMessage;
// };
export const sendMessageToUser = async (senderId, receiverId, message, imageUrls) => {
  // 1️⃣ Clean up database state
  await lazyEndInactiveSessions();

  // 2️⃣ Get sender details
  const sender = await prisma.user.findUnique({
    where: { id: senderId },
    select: { id: true, fullName: true, role: true },
  });
  if (!sender) throw new Error("Sender not found!");

  // 3️⃣ Identify Roles
  let studentId, facilitatorId, facilitatorRole;
  if (sender.role === "MENTOR" || sender.role === "EDUCATOR") {
    facilitatorId = sender.id;
    facilitatorRole = sender.role;
    studentId = receiverId;
  } else {
    studentId = sender.id;
    facilitatorId = receiverId;
    facilitatorRole = "MENTOR"; 
  }

  // 4️⃣ Session Management Logic
  let session = await prisma.chatSession.findFirst({
    where: { studentId, facilitatorId, status: "ACTIVE" },
  });

  if (!session) {
    // Check if there's a booking happening right now
    const now = new Date();
    const scheduled = await prisma.chatSession.findFirst({
      where: {
        studentId,
        facilitatorId,
        status: "SCHEDULED",
        startTime: { lte: now },
        endTime: { gte: now }
      }
    });

    if (scheduled) {
      // START THE BOOKED SESSION
      session = await prisma.chatSession.update({
        where: { id: scheduled.id },
        data: {
          status: "ACTIVE",
          startedAt: now,
          lastMessageAt: now,
          totalMessages: 1
        }
      });
    } else {
      // CREATE AD-HOC SESSION
      session = await prisma.chatSession.create({
        data: {
          studentId,
          facilitatorId,
          facilitatorRole,
          status: "ACTIVE",
          startedAt: now,
          lastMessageAt: now,
          totalMessages: 1
        }
      });
    }
  } else {
    // UPDATE EXISTING ACTIVE SESSION
    session = await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        lastMessageAt: new Date(),
        totalMessages: { increment: 1 }
      }
    });
  }

  // 5️⃣ Manage Conversation Record
  let conversation = await prisma.conversation.findFirst({
    where: {
      OR: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId },
      ],
    },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: { senderId, receiverId },
    });
  }

  // 6️⃣ Save Message (Prisma)
  const newMessage = await prisma.message.create({
    data: {
      senderId,
      receiverId,
      conversationId: conversation.id,
      message,
      images: imageUrls,
    },
  });

  // 7️⃣ Sync to Firestore (Real-time UI)
  const firestoreMessage = {
    senderId: String(senderId),
    senderName: sender.fullName,
    message,
    images: imageUrls || [],
    receiverId: String(receiverId),
    seen: false,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  };

  await admin.firestore()
    .collection("chats")
    .doc(String(conversation.id))
    .collection("messages")
    .add(firestoreMessage);

  // 8️⃣ Trigger Push Notification
  const receiver = await prisma.user.findUnique({
    where: { id: receiverId },
    select: { fcmToken: true },
  });

  if (receiver?.fcmToken) {
    await sendNotification(
      receiver.fcmToken,
      `${sender.fullName} sent a message`,
      message,
      { conversationId: String(conversation.id) }
    );
  }

  return newMessage;
};


/**
 * Fetch user chat list
 */
// export const getUserChatListService = async (userId) => {
//   const conversations = await prisma.conversation.findMany({
//     where: {
//       OR: [{ senderId: userId }, { receiverId: userId }],
//     },
//     include: {
//       sender: {
//         select: {
//           id: true,
//           profileImage: true,
//           fullName: true,
//           onlineStatus: true,
//         },
//       },
//       receiver: {
//         select: {
//           id: true,
//           fullName: true,
//           profileImage: true,
//           onlineStatus: true,
//         },
//       },
//       messages: {
//         orderBy: { createdAt: "desc" },
//         take: 1,
//       },
//     },
//   });

//   const chatList = await Promise.all(
//     conversations.map(async (convo) => {
//       const otherUser =
//         convo.senderId === userId ? convo.receiver : convo.sender;

//       let firebaseUnseenCount = 0;

//       try {
//         const messagesRef = admin
//           .firestore()
//           .collection("chats")
//           .doc(convo.id.toString())
//           .collection("messages");

//         const snapshot = await messagesRef
//           .where("receiverId", "==", String(userId))
//           .where("senderId", "==", String(otherUser.id))
//           .where("seen", "==", false)
//           .get();

//         firebaseUnseenCount = snapshot.size;
//       } catch (error) {
//         console.error("Firebase error:", error);
//       }

//       return {
//         userID: otherUser.id,
//         userName: otherUser.fullName,
//         image: otherUser.profileImage,
//         isOnline: otherUser.onlineStatus,
//         lastMessage: convo.messages[0]?.message || null,
//         lastMessageTime: convo.messages[0]?.createdAt || null,
//         unreadMessages: firebaseUnseenCount,
//         conversationId: convo.id,
//       };
//     })
//   );

//   return chatList;
// };

export const getUserChatListService = async (userId) => {
  // 1️⃣ Fetch all conversations involving the user
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ senderId: userId }, { receiverId: userId }],
    },
    include: {
      sender: {
        select: {
          id: true,
          profileImage: true,
          fullName: true,
          onlineStatus: true,
        },
      },
      receiver: {
        select: {
          id: true,
          fullName: true,
          profileImage: true,
          onlineStatus: true,
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1, // Only get the most recent message
      },
    },
  });

  // 2️⃣ Map conversations to chat items
  const chatList = await Promise.all(
    conversations.map(async (convo) => {
      const otherUser =
        convo.senderId === userId ? convo.receiver : convo.sender;

      let firebaseUnseenCount = 0;

      // 3️⃣ Count unseen messages in Firebase
      try {
        const messagesRef = admin
          .firestore()
          .collection("chats")
          .doc(convo.id.toString())
          .collection("messages");

        const snapshot = await messagesRef
          .where("receiverId", "==", String(userId))
          .where("senderId", "==", String(otherUser.id))
          .where("seen", "==", false)
          .get();

        firebaseUnseenCount = snapshot.size;
      } catch (error) {
        console.error("Firebase error:", error);
      }

      return {
        userID: otherUser.id,
        userName: otherUser.fullName,
        image: otherUser.profileImage,
        isOnline: otherUser.onlineStatus,
        lastMessage: convo.messages[0]?.message || null,
        lastMessageTime: convo.messages[0]?.createdAt || null,
        unreadMessages: firebaseUnseenCount,
        conversationId: convo.id,
      };
    })
  );

  // 4️⃣ Sort chat list by most recent message first
  chatList.sort((a, b) => {
    if (!a.lastMessageTime) return 1;
    if (!b.lastMessageTime) return -1;
    return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime();
  });

  return chatList;
};

/**
 * Update user offline status
 */
export const updateUserOfflineStatus = async (userId) => {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existingUser) {
    throw new Error("User not found");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { onlineStatus: false },
  });
};

/**
 * Update user online status
 */
export const updateUserOnlineStatus = async (userId) => {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existingUser) {
    throw new Error("User not found");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { onlineStatus: true },
  });
};

/**
 * Save FCM token
 */
export const saveFcmTokenService = async (userId, fcmToken) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return prisma.user.update({
    where: { id: userId },
    data: { fcmToken },
  });
};
