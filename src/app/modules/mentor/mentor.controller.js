import catchAsync from "../../../shared/catchAsync.js";
import sendResponse from "../../../shared/sendResponse.js";
import httpStatus from "http-status";
import { getAllMentors as getAllMentorsService, getProfilebytoken ,getMentorStudentsByToken,getStudentActivityById, addNoteServices, getNoteServices, deleteNoteServices, updateNoteServices, getMyChatSessions, getMentorBookedStudents, getMentorSuccessRate, getMentorNotifications, getAssignedStudentsJournals, addMentorComment, getMentorStats, deleteNoteService} from "./mentor.service.js";
import { getProfileById } from "../User/userControllere.js";

/**
 * Controller to get all mentors.
 */
export const getAllMentors = catchAsync(async (req, res) => {
  const result = await getAllMentorsService();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Mentors retrieved successfully",
    data: result,
  });
});

export const gettoken = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const user = await getProfilebytoken(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//mentor wise student


export const getMentorStudentsToken = async (req, res) => {
  try {
    const { id: mentorId } = req.user;

    const students = await getMentorStudentsByToken(mentorId);

    if (!students || students.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No students assigned to this mentor",
      });
    }

    res.json({
      success: true,
      data: students,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//studen details


export const getStudentActivityByStudentId = async (req, res) => {
  try {
    const { studentId } = req.params;

    const studentData = await getStudentActivityById(studentId);

    if (!studentData) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.json({
      success: true,
      data: studentData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const addNote = catchAsync(async (req, res) => {
  const { id: menteeId } = req.user
  const { title, notes } = req.body

  const result = await addNoteServices(menteeId, { title, notes })

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Note created successfully",
    data: result,
  })
})


export const getNote = catchAsync(async (req, res) => {
  const { id: menteeId } = req.user

  const result = await getNoteServices(menteeId)

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notes fetched successfully",
    data: result,
  })
})


// Update note
export const updateNote = catchAsync(async (req, res) => {
  const { id: userId } = req.user
  const { noteId } = req.params

  const result = await updateNoteServices(userId, noteId, req.body)

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Note updated successfully",
    data: result,
  })
})

// Delete note
export const deleteNote = catchAsync(async (req, res) => {
  const { id: userId } = req.user
  const { noteId } = req.params

  const result = await deleteNoteServices(userId, noteId)

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Note deleted successfully",
    data: result,
  })
})

//new 
/**
 * Controller to fetch chat sessions based on the Authenticated User (from Token)
 * This works for both Students and Mentors/Facilitators.
 */
export const getMyChatSessionsController = async (req, res) => {
  try {
    // 1️⃣ Extract ID and Role from the decoded token (populated by your auth middleware)
    const { id: userId, role } = req.user;

    // 2️⃣ Call the service function (created in the previous step)
    // We pass both ID and Role to filter the database correctly
    const sessions = await getMyChatSessions(userId, role);

    // 3️⃣ Check if sessions exist
    if (!sessions || sessions.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No chat sessions found for this user.",
        data: [],
      });
    }

    // 4️⃣ Return the formatted data
    return res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });

  } catch (error) {
    console.error("Error in getMyChatSessionsController:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching chat sessions.",
      error: error.message,
    });
  }
};

export const getMentorBookedSessionsController = async (req, res) => {
  try {
    // 1️⃣ Extract mentor ID from token
    const { id: mentorId } = req.user;

    // 2️⃣ Fetch data
    const sessions = await getMentorBookedStudents(mentorId);

    // 3️⃣ Format response
    const formattedData = sessions.map((s) => ({
      sessionId: s.id,
      studentName: s.student.fullName,
      studentId:s.student.id,
      studentImage: s.student.profileImage,
      studentEmail: s.student.email,
      scheduledDate: s.scheduledDate,
      startTime: s.startTime,
      endTime: s.endTime,
      status: s.status,
    }));

    res.status(200).json({
      success: true,
      count: formattedData.length,
      data: formattedData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch student bookings",
      error: error.message,
    });
  }
};

//successrate
export class MentorPerformanceController {
  /**
   * GET /api/v1/mentors/performance/:id
   */
  static getPerformanceScore = async (req, res) => {
    try {
      const { id: mentorId } = req.user;

      if (!mentorId) {
        return res.status(400).json({
          success: false,
          message: "Mentor ID is required",
        });
      }

      const performanceData = await getMentorSuccessRate(mentorId);

      return res.status(200).json({
        success: true,
        data: performanceData,
      });

    } catch (error) {
      // Handle the "Mentor not found" error from service
      if (error.message === "Mentor not found") {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }

      // Generic Server Error
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: error.message,
      });
    }
  };
}
//notifactions
export class MentorNotificationController {
  /**
   * GET /api/v1/mentors/notifications
   */
  static getMyNotifications = async (req, res) => {
    try {
      const mentorId = req.user?.id;

      if (!mentorId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Mentor ID not found",
        });
      }

      const notifications = await getMentorNotifications(mentorId);

      return res.status(200).json({
        success: true,
        count: notifications.length,
        data: notifications,
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: error.message,
      });
    }
  };
}

//jural
export class MentorJournalController {
  static getMenteesJournals = async (req, res) => {
    try {
      const mentorId = req.user?.id;

      if (!mentorId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const journals = await getAssignedStudentsJournals(mentorId);

      return res.status(200).json({
        success: true,
        count: journals.length,
        data: journals
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch student journals",
        error: error.message
      });
    }
  };
}

//addcommont
export class JournalCommentController {
  static postComment = async (req, res) => {
    try {
      const { journalId } = req.params;
      const { comment } = req.body;
      const mentorName = req.user?.fullName || "Your Mentor";

      if (!comment) {
        return res.status(400).json({ success: false, message: "Comment text is required" });
      }

      const result = await addMentorComment(journalId, mentorName, comment);

      return res.status(200).json({
        success: true,
        message: "Comment added and student notified",
        data: result
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Error adding comment",
        error: error.message
      });
    }
  };
}


///
export class MentorStatsController {
  /**
   * GET /api/v1/mentors/stats
   */
  static getMyStats = async (req, res) => {
    try {
      const mentorId = req.user?.id;

      if (!mentorId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const stats = await getMentorStats(mentorId);

      return res.status(200).json({
        success: true,
        data: stats
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Error fetching mentor stats",
        error: error.message
      });
    }
  };
}
//delete
export class NoteController {
  /**
   * DELETE /api/v1/notes/:id
   */
  static deleteNote = async (req, res) => {
    try {
      const { id: noteId } = req.params;
      const userId = req.user?.id;

      if (!noteId) {
        return res.status(400).json({
          success: false,
          message: "Note ID is required",
        });
      }

      await deleteNoteService(noteId, userId);

      return res.status(200).json({
        success: true,
        message: "Note deleted successfully",
      });

    } catch (error) {
      // P2025 is Prisma's error code for "Record to delete does not exist"
      if (error.code === 'P2025') {
        return res.status(404).json({
          success: false,
          message: "Note not found or you do not have permission to delete it",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: error.message,
      });
    }
  };
}