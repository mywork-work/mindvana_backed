import { where } from "sequelize";
import { prisma } from "../../../shared/databaseConnection.js";
import { lazyEndInactiveSessions } from "../message/messageServices.js";

/**
 * Retrieves all users with the role of MENTOR, including their assigned student IDs.
 * @returns {Promise<User[]>} A promise that resolves to an array of mentor users.
 */
export const getAllMentors = async () => {
  const mentorsWithLinks = await prisma.user.findMany({
    where: {
      role: 'MENTOR',
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      profileImage: true,
      country: true,
      skills: true,
      availability: true,
      bio: true,
      mentorLinks: {
        select: {
          menteeId: true,
        },
      },
    },
  });

  // Transform the data to have a flat array of student IDs
  const mentors = mentorsWithLinks.map(mentor => {
    const { mentorLinks, ...rest } = mentor;
    return {
      ...rest,
      assignedStudentIds: mentorLinks.map(link => link.menteeId),
    };
  });

  return mentors;
};

export const getProfilebytoken = async (userId) => {
  return await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      school: true,
      className: true,
      skills: true,
      availability: true,
      bio: true,
      country: true,
      profileImage: true,
      createdAt: true,
    },
  });
};

//list of assign mentor
/* ---------------- HELPER ---------------- */
const calculateSuccessScore = ({
  checkIns,
  journals,
  games,
  messages,
}) => {
  const checkInScore = Math.min(checkIns / 7, 1) * 30;
  const journalScore = Math.min(journals / 7, 1) * 25;
  const gameScore = Math.min(games / 5, 1) * 25;
  const messageScore = Math.min(messages / 20, 1) * 20;

  return Math.round(
    checkInScore + journalScore + gameScore + messageScore
  );
};

export const getMentorStudentsByToken = async (mentorId) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const assignments = await prisma.mentorAssignment.findMany({
    where: { mentorId },
    select: {
      mentee: {
        select: {
          id: true,
          fullName: true,
          email: true,
          school: true,
          className: true,
          profileImage: true,
          createdAt: true,

          checkIns: {
            where: { createdAt: { gte: sevenDaysAgo } },
            select: { id: true },
          },
          journals: {
            where: { createdAt: { gte: sevenDaysAgo } },
            select: { id: true },
          },
          games: {
            where: { createdAt: { gte: sevenDaysAgo } },
            select: { id: true },
          },
          messagesSent: {
            where: { createdAt: { gte: sevenDaysAgo } },
            select: { id: true },
          },
        },
      },
    },
  });

  return assignments.map(({ mentee }) => {
    const score = calculateSuccessScore({
      checkIns: mentee.checkIns.length,
      journals: mentee.journals.length,
      games: mentee.games.length,
      messages: mentee.messagesSent.length,
    });

    return {
      id: mentee.id,
      fullName: mentee.fullName,
      email: mentee.email,
      school: mentee.school,
      className: mentee.className,
      profileImage: mentee.profileImage,
      createdAt: mentee.createdAt,
      successScore7Days: score,
    };
  });
};

//student detaiks

export const getStudentActivityById = async (studentId) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      fullName: true,
      email: true,
      school: true,
      className: true,
      profileImage: true,
      createdAt: true,

      checkIns: {
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { id: true, createdAt: true },
      },
      journals: {
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { id: true },
      },
      games: {
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { id: true },
      },
      messagesSent: {
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { id: true, createdAt: true },
      },
      messagesReceived: {
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { id: true, createdAt: true, isSeen: true },
      },
    },
  });

  if (!student) return null;

  /* -------- Percentages -------- */
  const checkInPercent = Math.min((student.checkIns.length / 7) * 100, 100);
  const journalPercent = Math.min((student.journals.length / 7) * 100, 100);
  const gamePercent = Math.min((student.games.length / 5) * 100, 100);
  const messagePercent = Math.min((student.messagesSent.length / 20) * 100, 100);

  /* -------- Message Response Time -------- */
  let avgResponseTimeMinutes = null;

  if (student.messagesReceived.length && student.messagesSent.length) {
    const responseTimes = student.messagesReceived
      .map((received) => {
        const reply = student.messagesSent.find(
          (sent) => sent.createdAt > received.createdAt
        );
        if (!reply) return null;
        return (reply.createdAt - received.createdAt) / 60000;
      })
      .filter(Boolean);

    if (responseTimes.length) {
      avgResponseTimeMinutes =
        Math.round(
          responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
        );
    }
  }

  /* -------- Overall Activity % -------- */
  const overallActivityPercent = Math.round(
    (checkInPercent +
      journalPercent +
      gamePercent +
      messagePercent) /
      4
  );

  return {
    studentProfile: {
      id: student.id,
      fullName: student.fullName,
      email: student.email,
      school: student.school,
      className: student.className,
      profileImage: student.profileImage,
      joinedAt: student.createdAt,
    },

    recentActivity: {
      checkInsLast7Days: student.checkIns.length,
      journalsLast7Days: student.journals.length,
      gamesLast7Days: student.games.length,
      messagesSentLast7Days: student.messagesSent.length,
    },

    participationPercentage: {
      checkIns: Math.round(checkInPercent),
      journals: Math.round(journalPercent),
      games: Math.round(gamePercent),
      messages: Math.round(messagePercent),
    },

    messageResponseTime: avgResponseTimeMinutes
      ? `${avgResponseTimeMinutes} minutes`
      : 0,

    overallActivityPercent,
  };
};


// add notes

export const addNoteServices = async (userId, noteData) => {
  const note = await prisma.note.create({
    data: {
      title: noteData.title,
      notes: noteData.notes,
      userId: userId,
    },
  })

  return note
}

//get by own notes
// get notes by logged-in user
export const getNoteServices = async (userId) => {
  const notes = await prisma.note.findMany({
    where: {
      userId: userId,
    },
    select: {
      id: true,
      title: true,
      notes: true,
      createdAt: true,
    },
  })

  return notes
}

// Update own note
export const updateNoteServices = async (userId, noteId, payload) => {
  const result = await prisma.note.updateMany({
    where: {
      id: noteId,
      userId: userId,
    },
    data: payload,
  })

  return result
}

// Delete own note
export const deleteNoteServices = async (userId, noteId) => {
  const result = await prisma.note.deleteMany({
    where: {
      id: noteId,
      userId: userId,
    },
  })

  return result
}

//mentor perfomces


/**
 * @param {string} userId - ID from the decoded token
 * @param {string} role - 'STUDENT' or 'FACILITATOR' (adjust based on your auth roles)
 */
export const getMyChatSessions = async (userId, role) => {
  // 1️⃣ End inactive sessions (good practice to keep this maintenance step)
  await lazyEndInactiveSessions();

  // 2️⃣ Build dynamic filter based on role
  // If the user is a student, we look for studentId. 
  // Otherwise, we look for facilitatorId.
  const whereFilter = role === 'STUDENT' 
    ? { studentId: userId } 
    : { facilitatorId: userId };

  // 3️⃣ Fetch sessions with the filter
  const sessions = await prisma.chatSession.findMany({
    where: whereFilter,
    orderBy: { startedAt: "desc" },
    include: {
      student: { select: { id: true, fullName: true, profileImage: true } },
      facilitator: { select: { id: true, fullName: true, profileImage: true } },
    },
  });

  // 4️⃣ Map to clean output
  return sessions.map((s) => ({
    sessionId: s.id,
    student: {
      id: s.student.id,
      name: s.student.fullName,
      image: s.student.profileImage,
    },
    facilitator: {
      id: s.facilitator.id,
      name: s.facilitator.fullName,
      image: s.facilitator.profileImage,
    },
    facilitatorRole: s.facilitatorRole,
    status: s.status,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    totalMessages: s.totalMessages || 0,
    avgResponseMs: s.avgResponseMs || null,
    comments: s.comments || null,
  }));
};


//mentor booked session student
export const getMentorBookedStudents = async (mentorId) => {
  return await prisma.chatSession.findMany({
    where: {
      facilitatorId: mentorId, // mentorId from token maps to facilitatorId
      status: "SCHEDULED"
    },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          profileImage: true,
          email: true // useful for mentor to contact student
        }
      }
    },
    orderBy: {
      startTime: "asc" // show the soonest sessions first
    }
  });
};

export const getMentorBookedStudentsByid = async (mentorId) => {
  return await prisma.chatSession.findMany({
    where: {
      facilitatorId: mentorId, // mentorId from token maps to facilitatorId
      status: "SCHEDULED"
    },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          profileImage: true,
          email: true // useful for mentor to contact student
        }
      }
    },
    orderBy: {
      startTime: "asc" // show the soonest sessions first
    }
  });
};


//sucess rate
const emotionScores = { 
  "Happy": 5, "Excited": 5, "Calm": 4, "Normal": 3, 
  "Confused": 2, "Sad": 2, "Anxious": 1, "Angry": 1 
};

export const getMentorSuccessRate = async (mentorId) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // 1. Fetch Mentor with their Mentees' activity
  const mentor = await prisma.user.findUnique({
    where: { id: mentorId },
    include: {
      mentorLinks: {
        include: { 
          mentee: { 
            include: { 
              checkIns: { where: { createdAt: { gte: sevenDaysAgo } } } 
            } 
          } 
        },
      },
    },
  });

  if (!mentor) throw new Error("Mentor not found");

  const students = mentor.mentorLinks.map((link) => link.mentee);
  if (students.length === 0) return { successScore: 0, message: "No students assigned" };

  // 2. Calculate Student Engagement Score (Average of all student check-ins)
  let totalEngagement = 0;
  students.forEach(student => {
    const avgEmotion = student.checkIns.length > 0
      ? student.checkIns.reduce((sum, ci) => sum + (emotionScores[ci.emotion] || 3), 0) / student.checkIns.length
      : 3; // Default to 'Normal' if no check-ins
    totalEngagement += (avgEmotion / 5) * 100;
  });
  
  const avgStudentEngagement = totalEngagement / students.length;

  // 3. Calculate Mentor Response Factor
  // We check how many messages the mentor sent in the last 7 days as a sign of activity
  const messageCount = await prisma.message.count({
    where: {
      senderId: mentorId,
      createdAt: { gte: sevenDaysAgo }
    }
  });

  // Response Factor: 1.0 if active (at least 5 messages), scales down if less active
  const activityFactor = messageCount >= 5 ? 1.0 : (messageCount / 5) * 0.5 + 0.5;

  // 4. Final Success Rate
  const successScore = Math.round(avgStudentEngagement * activityFactor);

  return {
    mentorName: mentor.fullName,
    successScore: Math.min(100, successScore),
    status: successScore >= 75 ? "High" : successScore >= 50 ? "Average" : "Low"
  };
};

//mantor notifactions
export const getMentorNotifications = async (mentorId) => {
  const notifications = await prisma.notification.findMany({
    where: {
      mentorId: mentorId,
    },
    orderBy: {
      createdAt: 'desc', // Show newest first
    },
    include: {
      // Optional: Include student details if you want to show their name/image in the list
      student: {
        select: {
          fullName: true,
          profileImage: true,
          className: true,
        }
      }
    }
  });

  return notifications;
};

// get all jurals
export const getAssignedStudentsJournals = async (mentorId) => {
  // 1. Find all students assigned to this mentor
  const assignments = await prisma.mentorAssignment.findMany({
    where: { mentorId: mentorId },
    select: { menteeId: true }
  });

  // Extract just the IDs into an array: ['id1', 'id2', ...]
  const studentIds = assignments.map(a => a.menteeId);

  // 2. Fetch journals for all those students
  const journals = await prisma.journal.findMany({
    where: {
      userId: { in: studentIds } // Use 'in' to match any ID in the array
    },
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      user: {
        select: {
          fullName: true,
          profileImage: true,
          className: true
        }
      }
    }
  });

  return journals;
};

//add commont

export const addMentorComment = async (journalId, mentorName, commentText) => {
  // 1. Update the journal with the mentor's comment
  const updatedJournal = await prisma.journal.update({
    where: { id: journalId },
    data: { comment: commentText },
    include: { user: { select: { id: true, fcmToken: true } } }
  });

  const studentId = updatedJournal.userId;
  const studentToken = updatedJournal.user?.fcmToken;

  const title = "New Mentor Comment";
  const message = `${mentorName} commented on your journal entry: "${updatedJournal.title || 'Untitled'}"`;

  // 2. Save notification for the Student in DB
  // Note: Since this is for a student, we set the studentId and leave mentorId null 
  // or adjust based on your specific Notification schema requirements.
  await prisma.notification.create({
    data: {
      title,
      message,
      studentId: studentId,
      mentorId: updatedJournal.userId, // Storing who the student belongs to
    },
  });

  // 3. Send Push Notification to the Student
  if (studentToken) {
    try {
      await sendNotification(studentToken, title, message, {
        journalId: updatedJournal.id,
        type: "MENTOR_COMMENT"
      });
    } catch (error) {
      console.error("FCM Error alerting student:", error);
    }
  }

  return updatedJournal;
};


/// 
export const getMentorStats = async (mentorId) => {
  // 1. Count unique mentees assigned to this mentor
  const studentCount = await prisma.mentorAssignment.count({
    where: { mentorId: mentorId }
  });

  // 2. Count total chat sessions involving this mentor
  const sessionCount = await prisma.chatSession.count({
    where: { facilitatorId: mentorId }
  });

  // 3. Optional: Count active sessions vs completed
  const activeSessions = await prisma.chatSession.count({
    where: { 
      facilitatorId: mentorId,
      status: 'ACTIVE'
    }
  });

  return {
    totalStudents: studentCount,
    totalSessions: sessionCount,
    activeSessions: activeSessions
  };
};


//
export const deleteNoteService = async (noteId, userId) => {
  const deletedNote = await prisma.note.delete({
    where: {
      id: noteId,
      userId: userId, // Security: Ensures the user owns the note they are deleting
    },
  });

  return deletedNote;
};