import { prisma } from "../../../shared/databaseConnection.js";
import { sendNotification } from "../../../helpers/notificationSender.js";

export const createCheckIn = async (checkInData) => {
  const { emotion, intensity, note, userId } = checkInData;

  // 1️⃣ Create the check-in
  const checkIn = await prisma.checkIn.create({
    data: { emotion, intensity, note, userId },
    include: {
      user: { select: { fullName: true, className: true } },
    },
  });

  const studentName = checkIn.user.fullName || "A student";
  const studentClass = checkIn.user.className || "N/A";

  // 2️⃣ Fetch all mentor assignments for this student
  const mentorAssignments = await prisma.mentorAssignment.findMany({
    where: { menteeId: userId },
    include: {
      mentor: { select: { id: true, fullName: true, fcmToken: true } },
    },
  });

  // 3️⃣ Only trigger notifications for specific moods
  const moodsToNotify = ["Sad", "Anxious", "Confused"];
  if (moodsToNotify.includes(emotion)) {
    for (const assignment of mentorAssignments) {
      const mentor = assignment.mentor;
      if (!mentor) continue;

      const title = "Student Mood Alert";
      const message = `${studentName} (Class: ${studentClass}) is feeling ${emotion}. Please check in with them.`;

      // Save notification in DB
      await prisma.notification.create({
        data: {
          title,
          message,
          mentorId: mentor.id,
          studentId: userId,
        },
      });

      // Send push notification if mentor has a token
      if (mentor.fcmToken) {
        await sendNotification(mentor.fcmToken, title, message, {
          checkInId: checkIn.id,
        });
      }
    }
  }

  // 4️⃣ Return check-in response (exclude user object)
  const { user, ...checkInResponse } = checkIn;
  return checkInResponse;
};


export const getCheckIns = async (userId) => {
    const checkIns = await prisma.checkIn.findMany({
        where: {
            userId,
        },
    });
    return checkIns;
};

export const getCheckIn = async (id, userId) => {
    const checkIn = await prisma.checkIn.findUnique({
        where: {
            id,
            userId,
        },
    });
    return checkIn;
};

export const updateCheckIn = async (id, updatedData, userId) => {
    const checkIn = await prisma.checkIn.update({
        where: {
            id,
            userId,
        },
        data: updatedData,
    });
    return checkIn;
};

export const deleteCheckIn = async (id, userId) => {
    await prisma.checkIn.delete({
        where: {
            id,
            userId,
        },
    });
};

export const assignMentorService = async (
  studentId,
  mentorId
) => {
  return await prisma.mentorAssignment.create({
    data: {
      mentorId,
      menteeId: studentId,
    },
  });
};


export const getMentorsService = async (studentId) => {
  const assignments = await prisma.mentorAssignment.findMany({
    where: {
      menteeId: studentId,
    },
    include: {
      mentor: {
        select: {
          id: true,
          email: true,
          fullName: true, 
          availability: true,
          bio: true,
          skills: true,
          profileImage: true,
          // 🔹 NEW PORTION: Fetch ALL sessions between this student and this mentor
          facilitatorSessions: {
            where: {
              studentId: studentId,
              // All conditions removed: fetches all statuses and all dates
            },
            orderBy: { startTime: "desc" }, // Most recent first
            select: {
              id: true,
              scheduledDate: true,
              startTime: true,
              endTime: true,
              status: true,
              totalMessages: true,
              comments: true
            }
          }
        },
      },
    },
  });

  return assignments.map(a => {
    const mentor = a.mentor;
    return {
      ...mentor,
      // Renamed to 'sessions' since it now contains the full list/history
      sessions: mentor.facilitatorSessions, 
      facilitatorSessions: undefined 
    };
  });
};


export const removeMentor = async (studentId, mentorId) => {
    return await prisma.user.update({
        where: { id: studentId },
        data: {
            mentors: {
                disconnect: { id: mentorId },
            },
        },
    });
};

export const getMenteesService = async (mentorId) => {
  const assignments = await prisma.mentorAssignment.findMany({
    where: {
      mentorId,
    },
    include: {
      mentee: {
        select: {
          id: true,
          email: true,
          fullNamen: true,
          className: true,
        },
      },
    },
  });

  return assignments.map(a => a.mentee);
};

export const createGameService = async (userId, gameData) => {
  const { startTime, endTime, ...rest } = gameData;
  const duration = Math.round((new Date(endTime) - new Date(startTime)) / 1000);

  const game = await prisma.game.create({
    data: {
      userId,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      duration,
      ...rest,
    },
  });
  return game;
};

export const getGamesService = async (userId) => {
  const games = await prisma.game.findMany({
    where: {
      userId,
    },
  });
  return games;
};

export const getGameByIdService = async (gameId, userId) => {
  const game = await prisma.game.findUnique({
    where: {
      id: gameId,
      userId,
    },
  });
  return game;
};

export const updateGameService = async (gameId, userId, gameData) => {
  const game = await prisma.game.update({
    where: {
      id: gameId,
      userId,
    },
    data: gameData,
  });
  return game;
};

export const deleteGameService = async (gameId, userId) => {
  await prisma.game.delete({
    where: {
      id: gameId,
      userId,
    },
  });
};

export const createJournal = async (userId, journalData) => {
  // 1. Create the journal entry
  const journal = await prisma.journal.create({
    data: {
      user: {
        connect: { id: userId },
      },
      ...journalData,
    },
    include: {
      user: { select: { fullName: true, className: true } },
    },
  });

  // 2. Define concerning feelings (normalized for matching)
  const concerningFeelings = ["sad", "overwhelmed", "angry", "lonely", "anxious"];
  const currentFeeling = journal.feeling?.toLowerCase();

  if (currentFeeling && concerningFeelings.includes(currentFeeling)) {
    // 3. Find mentors assigned to this student
    const mentorAssignments = await prisma.mentorAssignment.findMany({
      where: { menteeId: userId },
      include: {
        mentor: { select: { id: true, fcmToken: true } },
      },
    });

    const studentName = journal.user.fullName || "A student";
    const studentClass = journal.user.className || "N/A";
    const title = "New Journal Alert";
    const message = `${studentName} (${studentClass}) shared a journal entry feeling ${journal.feeling}.`;

    for (const assignment of mentorAssignments) {
      const mentor = assignment.mentor;
      if (!mentor) continue;

      // 4. Save notification to Database
      await prisma.notification.create({
        data: {
          title,
          message,
          mentorId: mentor.id,
          studentId: userId,
        },
      });

      // 5. Send Push Notification via FCM
      if (mentor.fcmToken) {
        try {
          await sendNotification(mentor.fcmToken, title, message, {
            journalId: journal.id,
            type: "JOURNAL_ALERT",
          });
        } catch (error) {
          // Keep failure silent in production to prevent blocking the user experience
          // but consider a dedicated error logger here
        }
      }
    }
  }

  return journal;
};

export const getJournals = async (userId) => {
  const journals = await prisma.journal.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
  return journals;
};

export const getJournal = async (id, userId) => {
  const journal = await prisma.journal.findFirst({
    where: {
      id,
      userId,
    },
  });
  return journal;
};

export const updateJournal = async (id, userId, updateData) => {
  // Ensure the user can only update their own journal
  const journal = await prisma.journal.updateMany({
    where: {
      id,
      userId,
    },
    data: updateData,
  });
  return journal;
};

export const deleteJournal = async (id, userId) => {
  // Ensure the user can only delete their own journal
  await prisma.journal.deleteMany({
    where: {
      id,
      userId,
    },
  });
};

//..............................games....................................
 export const addImpulseControl = async (data) => {
  return await prisma.impulseController.create({
    data: {
      scenario: data.scenario
    }
  });
};

//...............get
export const getAllimpluse = async () => {
  return await prisma.impulseController.findMany();
};
/**
 * Fetch all scenarios and shuffle the order
 */
export const getShuffledScenarios = async () => {
  const scenarios = await prisma.impulseController.findMany();

  if (!scenarios || scenarios.length === 0) {
    return null; // No scenarios in DB
  }

  // Shuffle the array
  const shuffled = shuffleArray(scenarios);

  // Return only the first scenario after shuffle
  return shuffled[0];
};

/**
 * Helper function to shuffle an array
 */
const shuffleArray = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};
//............result this game 
export const saveImpulseResult = async (data, userId) => {
  const {
    scenarioId,
    total_time,
    remaining_time,
    impulse_score,
    answer,
    correct_answer
  } = data;

  // 1️⃣ Handle no answer
  const noAnswer = !answer || answer.trim() === "";

  // 2️⃣ Calculate success score for analytics (time factor)
  const timeFactor = total_time > 0 ? remaining_time / total_time : 1;
  let success_score = Math.round(impulse_score * timeFactor);

  // Penalize if answer is wrong
  if (!noAnswer && correct_answer && answer !== correct_answer) {
    success_score = Math.round(success_score * 0.7);
  }

  // 3️⃣ Feedback based on IMPULSE SCORE
  const messages = {
    very_bad: ["Very Bad!", "Oops! Try harder next time", "Needs Improvement"],
    try_again: ["Try Again!", "Almost there", "Keep Practicing"],
    good: ["Good!", "Nice work", "Well Done"],
    excellent: ["Excellent!", "Perfect!", "Amazing!"],
    no_answer: ["Please select an answer next time", "Don't skip your choice"]
  };

  let feedback = "";

  if (noAnswer) {
    feedback = messages.no_answer[Math.floor(Math.random() * messages.no_answer.length)];
  } else if (impulse_score <= 49) {
    feedback = messages.excellent[Math.floor(Math.random() * messages.excellent.length)];
  } else if (impulse_score <= 69) {
    feedback = messages.good[Math.floor(Math.random() * messages.good.length)];
  } else if (impulse_score <= 89) {
    feedback = messages.try_again[Math.floor(Math.random() * messages.try_again.length)];
  } else { // 90-100
    feedback = messages.very_bad[Math.floor(Math.random() * messages.very_bad.length)];
  }

  // 4️⃣ Save to DB
  const result = await prisma.impulseResult.create({
    data: {
      userId,
      scenarioId,
      total_time,
      remaining_time,
      impulse_score,
      answer: answer || null,
      success_score,
      feedback
    }
  });

  return result;
};



/**
 * Optional: get user attempts and average success
 */
export const getUserStats = async (userId) => {
  const attempts = await prisma.impulseResult.findMany({
    where: { userId }
  });

  const totalAttempts = attempts.length;
  const successAttempts = attempts.filter(a => a.success_score >= 70).length; // consider >=70 as success
  const avgSuccess = totalAttempts ? (attempts.reduce((a, b) => a + b.success_score, 0) / totalAttempts).toFixed(2) : 0;
 return {
    totalAttempts,
    successAttempts,
    avgSuccess
  };
};

//...........................game nno 2...................................
export const addMisinterpreted = async (data) => {
  return await prisma.misinterpreted.create({
    data: data, // pass the whole object
  });
};
// gat
// services/misinterpretedService.js


export const getRandomScenario = async () => {
  // Fetch all scenarios
  const scenarios = await prisma.misinterpreted.findMany();

  if (!scenarios.length) return null;

  // Shuffle array
  const shuffled = scenarios.sort(() => 0.5 - Math.random());

  // Return first one
  return shuffled[0];
};
//delete .......................
// Update scenario by ID
export const updateScenario = async (id, data) => {
  return await prisma.misinterpreted.update({
    where: { id: Number(id) },
    data: data,
  });
};

// Delete scenario by ID
export const deleteScenario = async (id) => {
  return await prisma.misinterpreted.delete({
    where: { id: Number(id) },
  });
};


//.........................game3 ........................
export const addGroupGame = async (data) => {
  return await prisma.groupProjectBottleneck.create({
    data: data, // pass the whole object
  });
};

export const getAllGroupservices = async () => {
  return await prisma.groupProjectBottleneck.findMany({
    orderBy: { createdAt: "desc" },
  });
};

// Get one random/shuffled scenario
export const getShuffledGroupProject = async () => {
  const scenarios = await prisma.groupProjectBottleneck.findMany();
  if (!scenarios.length) return null;
  // Shuffle and return one
  const shuffled = scenarios.sort(() => Math.random() - 0.5);
  return shuffled[0];
};

// Update scenario by ID
export const updateGroupProjectScenario = async (id, updateData) => {
  return await prisma.groupProjectBottleneck.update({
    where: { id },
    data: updateData
  });
};

// Delete scenario by ID
export const deleteGroupProjectScenario = async (id) => {
  return await prisma.groupProjectBottleneck.delete({
    where: { id }
  });
};

//result....................

export const saveGroupProjectResult = async ({ userId, scenarioId , points }) => {
  // 1. Count previous attempts
  const previousAttempts = await prisma.groupProjectResult.findMany({
    where: { userId, scenarioId },
    orderBy: { attempt: 'asc' }
  });

  const attemptNumber = previousAttempts.length + 1;

  // 2. Save new attempt
  const result = await prisma.groupProjectResult.create({
    data: {
      userId,
      scenarioId,
      points,
      attempt: attemptNumber
    }
  });

  // 3. Calculate average score across all attempts
  const allPoints = [...previousAttempts.map(r => r.points), points];
  const avgScore = (allPoints.reduce((a,b) => a+b, 0) / (10 * allPoints.length)) * 100;

  return { result, avgScore };
};
export const saveMisinResult = async ({ userId, scenarioId , points }) => {
  // 1. Count previous attempts
  const previousAttempts = await prisma.MisinterpretedResult.findMany({
    where: { userId, scenarioId },
    orderBy: { attempt: 'asc' }
  });

  const attemptNumber = previousAttempts.length + 1;

  // 2. Save new attempt
  const result = await prisma.MisinterpretedResult.create({
    data: {
      userId,
      scenarioId,
      points,
      attempt: attemptNumber
    }
  });

  // 3. Calculate average score across all attempts
  const allPoints = [...previousAttempts.map(r => r.points), points];
  const avgScore = (allPoints.reduce((a,b) => a+b, 0) / (10 * allPoints.length)) * 100;

  return { result, avgScore };
};

//  new GME NO5...................................

/* CREATE */
export const createPlaygroundBystander = async (data) => {
  return await prisma.playgroundBystander.create({
    data,
  });
};

/* GET ALL */
export const getAllPlaygroundBystanders = async () => {
  return await prisma.playgroundBystander.findMany({
    orderBy: { createdAt: "desc" },
  });
};

/* GET SHUFFLED ONE */
export const getShuffledPlaygroundBystander = async () => {
  const items = await prisma.playgroundBystander.findMany();
  if (!items.length) return null;

  const randomIndex = Math.floor(Math.random() * items.length);
  return items[randomIndex];
};

/* GET BY ID */
export const getPlaygroundBystanderById = async (id) => {
  return await prisma.playgroundBystander.findUnique({
    where: { id: Number(id) },
  });
};

/* UPDATE */
export const updatePlaygroundBystander = async (id, data) => {
  return await prisma.playgroundBystander.update({
    where: { id: Number(id) },
    data,
  });
};

/* DELETE */
export const deletePlaygroundBystander = async (id) => {
  return await prisma.playgroundBystander.delete({
    where: { id: Number(id) },
  });
};

//new game 7/.............................
export const createDigital = async (data) => {
  return await prisma.DigitalOvershare .create({
    data,
  });
};
//get.....
export const getAllDigital = async () => {
  return await prisma.DigitalOvershare.findMany({
    orderBy: { createdAt: "desc" },
  });
};
//
/* GET SHUFFLED ONE */
export const getShuffledDigital = async () => {
  const items = await prisma.DigitalOvershare.findMany();
  if (!items.length) return null;

  const randomIndex = Math.floor(Math.random() * items.length);
  return items[randomIndex];
};
//
/* UPDATE */
export const updateDigital = async (id, data) => {
  return await prisma.DigitalOvershare.update({
    where: { id: Number(id) },
    data,
  });
};

/* DELETE */
export const deleteDigital = async (id) => {
  return await prisma.DigitalOvershare.delete({
    where: { id: Number(id) },
  });
};

// new game result
export const saveGroundsResult = async ({ userId, scenarioId , points }) => {
  // 1. Count previous attempts
  const previousAttempts = await prisma.PlaygroundResult.findMany({
    where: { userId, scenarioId },
    orderBy: { attempt: 'asc' }
  });

  const attemptNumber = previousAttempts.length + 1;

  // 2. Save new attempt
  const result = await prisma.PlaygroundResult.create({
    data: {
      userId,
      scenarioId,
      points,
      attempt: attemptNumber
    }
  });

  // 3. Calculate average score across all attempts
  const allPoints = [...previousAttempts.map(r => r.points), points];
  const avgScore = (allPoints.reduce((a,b) => a+b, 0) / (10 * allPoints.length)) * 100;

  return { result, avgScore };
};

export const saveDigitalResult = async ({ userId, scenarioId , points }) => {
  // 1. Count previous attempts
  const previousAttempts = await prisma.DigitalResult.findMany({
    where: { userId, scenarioId },
    orderBy: { attempt: 'asc' }
  });

  const attemptNumber = previousAttempts.length + 1;

  // 2. Save new attempt
  const result = await prisma.DigitalResult.create({
    data: {
      userId,
      scenarioId,
      points,
      attempt: attemptNumber
    }
  });

  // 3. Calculate average score across all attempts
  const allPoints = [...previousAttempts.map(r => r.points), points];
  const avgScore = (allPoints.reduce((a,b) => a+b, 0) / (10 * allPoints.length)) * 100;

  return { result, avgScore };
};

//impluse
export const updateImplus = async (id, data) => {
  return await prisma.impulseController.update({
    where: { id: Number(id) },
    data,
  });
};

/* DELETE */
export const deleteImplus = async (id) => {
  return await prisma.impulseController.delete({
    where: { id: Number(id) },
  });
};

//
export const getAllmin = async () => {
  return await prisma.misinterpreted.findMany({
    orderBy: { createdAt: "desc" },
  });
};


// content visivlity ..................


/**
 * Admin: save / update class-wise visibility
 */
export const saveGameVisibilityService = async (gameName, classVisibility) => {
  // remove old records
  await prisma.gameClassVisibility.deleteMany({
    where: { gameName }
  });

  // insert new ones
  return prisma.gameClassVisibility.createMany({
    data: classVisibility.map(v => ({
      gameName: gameName,
      className: v.className,
      isVisible: v.isVisible
    }))
  });
};

/**
 * Admin: get visibility for edit screen
 */
export const getGameVisibilityService = async (gameName) => {
  return prisma.gameClassVisibility.findMany({
    where: { gameName },
    select: {
      className: true,
      isVisible: true
    }
  });
};

/**
 * Student: get visible games by class
 */
export const getClassGamesVisibilityService = async (className) => {
  // Get all games with visibility for this class
  const games = await prisma.gameClassVisibility.findMany({
    where: { className },
    select: {
      gameName: true,
      isVisible: true
    }
  });

  return games;
};



//booking sessions 
export const bookChatSession = async (studentId, data) => {
  const { facilitatorId, facilitatorRole, scheduledDate, startTime, endTime } = data;

  // 1️⃣ Fetch student details to get the name for the notification
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { fullName: true }
  });

  // 2️⃣ Create the Session (Booking)
  const newSession = await prisma.chatSession.create({
    data: {
      studentId,
      facilitatorId,
      facilitatorRole,
      scheduledDate: new Date(scheduledDate),
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      status: "SCHEDULED",
    },
    include: {
      facilitator: { select: { id: true, fcmToken: true } }
    }
  });

  // 3️⃣ Prepare Notification Content
  const dateString = new Date(scheduledDate).toLocaleDateString();
  const timeString = new Date(startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const title = "New Session Booked! 📅";
  const message = `${student.fullName} booked a session for ${dateString} at ${timeString}.`;

  // 4️⃣ Save to Database Notifications table
  await prisma.notification.create({
    data: {
      title,
      message,
      mentorId: facilitatorId, // The person receiving the notification
      studentId: studentId,
      // sessionId: newSession.id (if your notification model supports this)
    },
  });

  // 5️⃣ Send Push Notification via FCM
  if (newSession.facilitator.fcmToken) {
    try {
      await sendNotification(newSession.facilitator.fcmToken, title, message, {
        sessionId: newSession.id,
        type: "SESSION_BOOKED"
      });
    } catch (fcmError) {
      console.error("FCM Push failed, but DB notification saved:", fcmError);
    }
  }

  return newSession;
};

//get own 
export const getStudentScheduledBookings = async (studentId) => {
  // Create a Date object set to the very start of today (00:00:00)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  return await prisma.chatSession.findMany({
    where: {
      studentId: studentId,
      status: "SCHEDULED",
      // Use the start of today so current-day bookings show up
      scheduledDate: { gte: todayStart } 
    },
    include: {
      facilitator: { 
        select: { 
          fullName: true, 
          id:true,
          profileImage: true,
          role: true 
        } 
      }
    },
    orderBy: {
      startTime: "asc"
    }
  });
};

//complane
 export const getAllComplaints = async () => {
  return await prisma.complaint.findMany({
    include: { user: true }, // Includes user details in the response
  });
};

export const getComplaintsByUser = async (userId) => {
  console.log("Searching database for userId:", userId); 
  return await prisma.complaint.findMany({
    where: { 
      userId: userId 
    },
    orderBy: { createdAt: 'desc' }
  });
};


// student success score 


export class StudentPerformanceService {
  static async getStudentSelfDashboard(studentId) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dateFilter = { gte: sevenDaysAgo };

    const s = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        // These models use 'createdAt' (camelCase)
        playgroundResults: { where: { createdAt: dateFilter } },
        groupProjectResults: { where: { createdAt: dateFilter } },
        misinterpretedResults: { where: { createdAt: dateFilter } },
        checkIns: { where: { createdAt: dateFilter } },
        journals: { where: { createdAt: dateFilter } },
        messagesSent: { where: { createdAt: dateFilter } },
        messagesReceived: { where: { createdAt: dateFilter } },
        
        // This specific model uses 'created_at' (snake_case)
        impulseResults: { where: { created_at: dateFilter } },
      },
    });

    if (!s) throw new Error("Student not found");

    // Helper to check if any game was played
    const hasGames = (
      s.playgroundResults.length + 
      s.impulseResults.length + 
      s.groupProjectResults.length + 
      s.misinterpretedResults.length
    ) > 0;

    const scores = {
      games: hasGames ? 100 : 0,
      checkIns: s.checkIns.length > 0 ? 100 : 0,
      journals: s.journals.length > 0 ? 100 : 0,
      messages: (s.messagesSent.length + s.messagesReceived.length) > 0 ? 100 : 0,
    };

    const successScore = Math.round(
      (scores.games + scores.checkIns + scores.journals + scores.messages) / 4
    );

    return {
      studentName: s.fullName,
      overallSuccessScore: successScore,
      
      message: StudentPerformanceService.getFeedbackMessage(successScore),
    };
  }

  static getFeedbackMessage(score) {
    if (score >= 75) return "Great job! You are highly engaged this week.";
    if (score >= 50) return "Good progress! Try to complete all modules to reach 100%.";
    return "You've been quiet lately. Join a game or write a journal entry to boost your score!";
  }
}