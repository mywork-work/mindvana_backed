import catchAsync from "../../../shared/catchAsync.js";
import sendResponse from "../../../shared/sendResponse.js";
import httpStatus from "http-status";
import { 
    createCheckIn as createCheckInService, 
    getCheckIns as getCheckInsService, 
    getCheckIn as getCheckInService, 
    updateCheckIn as updateCheckInService, 
    deleteCheckIn as deleteCheckInService,
    assignMentorService,
    getMentorsService,
    removeMentor as removeMentorService,
   getMenteesService,
   createGameService,
   getGamesService,
   getGameByIdService,
   updateGameService,
   deleteGameService,
   createJournal as createJournalService,
   getJournals as getJournalsService,
   getJournal as getJournalService,
   updateJournal as updateJournalService,
   deleteJournal as deleteJournalService,
   addImpulseControl,
   getShuffledScenarios,
   getUserStats,
   saveImpulseResult,
   addMisinterpreted,
   getRandomScenario,
   deleteScenario,
   updateScenario,
   addGroupGame,
   deleteGroupProjectScenario,
   updateGroupProjectScenario,
   getShuffledGroupProject,
   saveGroupProjectResult,
   saveMisinResult,
   deletePlaygroundBystander,
   updatePlaygroundBystander,
   getPlaygroundBystanderById,
   getShuffledPlaygroundBystander,
   getAllPlaygroundBystanders,
   createPlaygroundBystander,
   createDigital,
   getAllDigital,
   getShuffledDigital,
   updateDigital,
   deleteDigital,
   saveDigitalResult,
   getAllimpluse,
   updateImplus,
   deleteImplus,
   saveGroundsResult,
   getAllmin,
   getAllGroupservices,
   saveGameVisibilityService,
   getGameVisibilityService,
   getClassGamesVisibilityService,
   bookChatSession,
   getStudentScheduledBookings,
   getAllComplaints,
   getComplaintsByUser,
   StudentPerformanceService
} from "./student.service.js";

export const createCheckIn = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const checkInData = { ...req.body, userId };
    const result = await createCheckInService(checkInData);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Check-in created successfully",
        data: result,
    });
});

export const getCheckIns = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const result = await getCheckInsService(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Check-ins retrieved successfully",
        data: result,
    });
});

export const getCheckIn = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await getCheckInService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Check-in retrieved successfully",
        data: result,
    });
});

export const updateCheckIn = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await updateCheckInService(id, req.body, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Check-in updated successfully",
        data: result,
    });
});

export const deleteCheckIn = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    await deleteCheckInService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Check-in deleted successfully",
    });
});

export const assignMentor = catchAsync(async (req, res) => {
  const { id: studentId } = req.user;
  const { mentorId } = req.body;

  const result = await assignMentorService(studentId, mentorId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Mentor assigned successfully",
    data: result,
  });
});


export const getMentors = catchAsync(async (req, res) => {
    const { id: studentId } = req.user;
    const result = await getMentorsService(studentId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Mentors retrieved successfully",
        data: result,
    });
});

export const removeMentor = catchAsync(async (req, res) => {
    const { id: studentId } = req.user;
    const { mentorId } = req.params;
    const result = await removeMentorService(studentId, mentorId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Mentor removed successfully",
        data: result,
    });
});

export const getMentees = catchAsync(async (req, res) => {
  const { id: mentorId } = req.user;

  const result = await getMenteesService(mentorId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Mentees retrieved successfully",
    data: result,
  });
});

export const createGame = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const result = await createGameService(userId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Game created successfully",
        data: result,
    });
});

export const getGames = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const result = await getGamesService(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Games retrieved successfully",
        data: result,
    });
});

export const getGame = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await getGameByIdService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Game retrieved successfully",
        data: result,
    });
});

export const updateGame = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await updateGameService(id, userId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Game updated successfully",
        data: result,
    });
});

export const deleteGame = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    await deleteGameService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Game deleted successfully",
    });
});

export const createJournal = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const journalData = { ...req.body };

    if (req.file) {
        let imagePath = req.file.path;
        // Replace backslashes with forward slashes for URL compatibility
        imagePath = imagePath.replace(/\\/g, '/');
        // Remove 'public/' prefix as it's typically served from the root
        if (imagePath.startsWith('public/')) {
            imagePath = imagePath.substring('public/'.length);
        }
        journalData.image = imagePath;
    }

    const result = await createJournalService(userId, journalData);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Journal entry created successfully",
        data: result,
    });
});

export const getJournals = catchAsync(async (req, res) => {
    const { id: userId } = req.user;
    const result = await getJournalsService(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Journal entries retrieved successfully",
        data: result,
    });
});

export const getJournal = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await getJournalService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Journal entry retrieved successfully",
        data: result,
    });
});

export const updateJournal = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    const result = await updateJournalService(id, userId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Journal entry updated successfully",
        data: result,
    });
});

export const deleteJournal = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { id: userId } = req.user;
    await deleteJournalService(id, userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Journal entry deleted successfully",
    });
});

//........................game ....................................//
 export const createImpulseScenario = async (req, res) => {
  try {
    const result = await addImpulseControl(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: "Failed to add scenario" });
  }
};
//get 
export const fetchShuffledScenarios = catchAsync(async (req, res) => {
  const scenario = await getShuffledScenarios();

  if (!scenario) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: "No scenarios found",
    });
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Random scenario fetched successfully",
    data: scenario,
  });
});

//
export const recordImpulseResult = catchAsync(async (req, res) => {
  // 1️⃣ Get userId from token
  const { id: userId } = req.user;

  // 2️⃣ Save the result
  const result = await saveImpulseResult(req.body, userId);

  // 3️⃣ Fetch user stats (optional)
  const userStats = await getUserStats(userId);

  // 4️⃣ Send response
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Impulse result saved successfully",
    data: {
      result,
      userStats
    }
  });
});

//..........................game no 2........................................//
export const createMisinterpretedScenario = catchAsync(async (req,res) => {
  const data = req.body;

  const scenario = await addMisinterpreted(data);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Misinterpreted scenario added successfully',
    data: scenario,
  });
});
//get
export const fetchRandomScenario = catchAsync(async (req, res) => {
  const scenario = await getRandomScenario();

  if (!scenario) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: "No scenarios found",
    });
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Random scenario fetched successfully",
    data: scenario,
  });
});

// Update by ID
export const updateMisinterpretedScenario = catchAsync(async (req, res) => {
  const scenario = await updateScenario(req.params.id, req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario updated successfully",
    data: scenario,
  });
});

// Delete by ID
export const deleteMisinterpretedScenario = catchAsync(async (req, res) => {
  await deleteScenario(req.params.id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario deleted successfully",
  });
});

//game 3..............................................//
export const createGroupProjectScenario = catchAsync(async (req, res) => {
  const data = req.body;
  const scenario = await addGroupGame(data);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Group Project scenario added successfully',
    data: scenario,
  });
});

// Get one random/shuffled scenario
export const fetchRandomGroupProjectScenario = catchAsync(async (req, res) => {
  const scenario = await getShuffledGroupProject();
  if (!scenario) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: "No Group Project scenarios found"
    });
  }
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Random Group Project scenario fetched successfully",
    data: scenario
  });
});

// Update scenario
export const updateGroupProjectScenarioController = catchAsync(async (req, res) => {
  const scenarioId = parseInt(req.params.id, 10);
  const updatedScenario = await updateGroupProjectScenario(scenarioId, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario updated successfully",
    data: updatedScenario
  });
});

// Delete scenario
export const deleteGroupProjectScenarioController = catchAsync(async (req, res) => {
  const scenarioId = parseInt(req.params.id, 10);
  const deletedScenario = await deleteGroupProjectScenario(scenarioId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario deleted successfully",
    data: deletedScenario
  });
});

//result
export const submitGroupProjectResult = catchAsync(async (req, res) => {
  const {scenarioId , points } = req.body;
  const { id: userId } = req.user;

  const { result, avgScore } = await saveGroupProjectResult({ userId,scenarioId,points });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Result saved successfully",
    data: { result, avgScore }
  });
});

export const misinResult = catchAsync(async (req, res) => {
  const {scenarioId , points } = req.body;
  const { id: userId } = req.user;

  const { result, avgScore } = await saveMisinResult({ userId,scenarioId,points });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Result saved successfully",
    data: { result, avgScore }
  });
});

//...................NEW GAME ....................................//
/* CREATE */
export const createScenario = catchAsync(async (req, res) => {
  const result = await createPlaygroundBystander(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Playground Bystander scenario created",
    data: result,
  });
});

/* GET ALL */
export const getAllScenarios = catchAsync(async (req, res) => {
  const result = await getAllPlaygroundBystanders();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenarios fetched successfully",
    data: result,
  });
});

/* GET SHUFFLED */
export const getShuffledScenario = catchAsync(async (req, res) => {
  const result = await getShuffledPlaygroundBystander();

  if (!result) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: "No scenario found",
    });
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Random scenario fetched",
    data: result,
  });
});

/* GET BY ID */
export const getScenarioById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const result = await getPlaygroundBystanderById(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario fetched",
    data: result,
  });
});

/* UPDATE */
export const updateGround = catchAsync(async (req, res) => {
  const { id } = req.params;
  const result = await updatePlaygroundBystander(id, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario updated successfully",
    data: result,
  });
});

/* DELETE */
export const deleteGroup = catchAsync(async (req, res) => {
  const { id } = req.params;
  await deletePlaygroundBystander(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario deleted successfully",
  });
});

//Digaatl games .................................
//...................NEW GAME ....................................//
/* CREATE */
export const createDigitalcontroller = catchAsync(async (req, res) => {
  const result = await createDigital(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Playground Bystander scenario created",
    data: result,
  });
});

/* GET ALL */
export const getAllDigitalcontroller = catchAsync(async (req, res) => {
  const result = await getAllDigital();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenarios fetched successfully",
    data: result,
  });
});

/* GET SHUFFLED */
export const getShuffledDigitalcontroller = catchAsync(async (req, res) => {
  const result = await getShuffledDigital();

  if (!result) {
    return sendResponse(res, {
      statusCode: 404,
      success: false,
      message: "No scenario found",
    });
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Random scenario fetched",
    data: result,
  });
});

/* GET BY ID */


/* UPDATE */
export const updateDigitalController = catchAsync(async (req, res) => {
  const { id } = req.params;
  const result = await updateDigital(id, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario updated successfully",
    data: result,
  });
});

/* DELETE */
export const deleteDigitalController = catchAsync(async (req, res) => {
  const { id } = req.params;
  await deleteDigital(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario deleted successfully",
  });
});

//result
export const submitGroundController = catchAsync(async (req, res) => {
  const {scenarioId , points } = req.body;
  const { id: userId } = req.user;
console.log(req.body)
  const { result, avgScore } = await saveGroundsResult({ userId,scenarioId,points });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Result saved successfully",
    data: { result, avgScore }
  });
});

export const submitDigitalController = catchAsync(async (req, res) => {
  const {scenarioId , points } = req.body;
  const { id: userId } = req.user;

  const { result, avgScore } = await saveDigitalResult({ userId,scenarioId,points });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Result saved successfully",
    data: { result, avgScore }
  });
});
//
export const getAllimpluscontroller = catchAsync(async (req, res) => {
  const result = await getAllimpluse();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenarios fetched successfully",
    data: result,
  });
});

//
/* UPDATE */
export const updateImpluseController = catchAsync(async (req, res) => {
  const { id } = req.params;
  const result = await updateImplus(id, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario updated successfully",
    data: result,
  });
});

/* DELETE */
export const deleteImpluseController = catchAsync(async (req, res) => {
  const { id } = req.params;
  await deleteImplus(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenario deleted successfully",
  });
});

export const getAllmincontroller = catchAsync(async (req, res) => {
  const result = await getAllmin();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenarios fetched successfully",
    data: result,
  });
});


export const getAllGroupedcontroller = catchAsync(async (req, res) => {
  const result = await getAllGroupservices();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Scenarios fetched successfully",
    data: result,
  });
});


/**
 * Admin: save class-wise visibility
 */
export const saveGameVisibility = async (req, res) => {
  try {
    const gameName = req.params.gameName;
    const classVisibility = req.body.classVisibility;

    if (!gameName || !Array.isArray(classVisibility)) {
      return res.status(400).json({ message: "Invalid request data" });
    }

    await saveGameVisibilityService(gameName, classVisibility);

    return res.status(200).json({
      message: "Game visibility saved successfully"
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Admin: get visibility (checkbox UI)
 */
export const getGameVisibility = async (req, res) => {
  try {
    const gameName = req.params.gameName;

    const visibility = await getGameVisibilityService(gameName);

    return res.status(200).json({
      gameName,
      visibility
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Student: get visible games
 */
export const getStudentGamesVisibility = async (req, res) => {
  try {
    const className = req.user.className; // from auth middleware

    const games = await getClassGamesVisibilityService(className);

    return res.status(200).json({
      className,
      games
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//
export const createBooking = async (req, res) => {
  try {
    const { id: studentId } = req.user; // From Token
    const bookingData = req.body;

    // Basic validation
    if (!bookingData.facilitatorId || !bookingData.startTime) {
      return res.status(400).json({ success: false, message: "Missing required booking fields." });
    }

    const newSession = await bookChatSession(studentId, bookingData);

    res.status(201).json({
      success: true,
      message: "Session booked successfully",
      data: newSession,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
//get own schudle
export const getMyScheduledSessions = async (req, res) => {
  try {
    const { id: studentId } = req.user; // Extracted from token

    const bookings = await getStudentScheduledBookings(studentId);

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings.map(b => ({
        bookingId: b.id,
        mentorName: b.facilitator.fullName,
        mentorImage: b.facilitator.profileImage,
        mentorId:b.facilitator.id,
        date: b.scheduledDate,
        start: b.startTime,
        end: b.endTime,
        status: b.status
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


export const getList = async (req, res) => {
  try {
    const complaints = await getAllComplaints();
    res.status(200).json(complaints);
  } catch (error) {
    console.error("DEBUG ERROR:", error); // <--- Add this line!
    res.status(500).json({ 
      error: 'Failed to fetch complaints',
      message: error.message // <--- Return this temporarily to see the cause
    });
  }
};


export const getMyComplaints = async (req, res) => {
  try {
    const complaints = await getComplaintsByUser(req.user.id);
    res.status(200).json({
      success: true,
      data: complaints 
    });
  } catch (error) {
    // THIS LINE IS CRITICAL:
    console.error("DEBUG PRISMA ERROR:", error); 
    
    res.status(500).json({ 
      success: false, 
      message: error.message // Temporarily send the real error to Postman
    });
  }
};



///profemece


export class StudentPerformanceController {
  /**
   * GET /api/dashboard
   * Fetches the dashboard data for the logged-in student
   */
  static async getMyDashboard(req, res) {
    try {
      // 1. Get student ID from the authenticated user (req.user)
      // Assuming you have an auth middleware that sets req.user
      const { id: studentId } = req.user; // Extracted from token

      if (!studentId) {
        return res.status(401).json({ 
          error: "Unauthorized", 
          message: "You must be logged in to view your dashboard." 
        });
      }

      // 2. Call the Service
      const dashboardData = await StudentPerformanceService.getStudentSelfDashboard(studentId);

      // 3. Return the results
      return res.status(200).json(dashboardData);

    } catch (error) {
      console.error("Dashboard Error:", error);

      // Handle specific "Not Found" error
      if (error.message === "Student not found") {
        return res.status(404).json({ error: "Not Found", message: error.message });
      }

      // Handle generic server errors
      return res.status(500).json({ 
        error: "Internal Server Error", 
        message: "An unexpected error occurred while loading your dashboard." 
      });
    }
  }
}