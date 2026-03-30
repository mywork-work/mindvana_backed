import catchAsync from "../../../shared/catchAsync.js";
import sendResponse from "../../../shared/sendResponse.js";
import httpStatus from "http-status";
import { 
    getDashboardData as getDashboardDataService,
    getClassAnalytics as getClassAnalyticsService,
    getStudentProfile as getStudentProfileService,
    updateStudentProfile as updateStudentProfileService,
    unassignMentor as unassignMentorService,
    getEmotionalAnalytics as getEmotionalAnalyticsService,
    StudentPerformanceService,
    getMentorDashboard,
    getStudentsAtRisk,
    getAllMentorservicess,
    getAllNotifications,
    markNotificationAsSeen,
    getAllChatSessions
} from "./educator.service.js";
import { assignMentorService } from "../student/student.service.js";

/**
 * Controller to get educator dashboard data.
 */
export const getDashboardData = catchAsync(async (req, res) => {
  const result = await getDashboardDataService();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Educator dashboard data retrieved successfully",
    data: result,
  });
});

/**
 * Controller to get detailed analytics for a specific class.
 */
export const getClassAnalytics = catchAsync(async (req, res) => {
    const { className } = req.params;
    const result = await getClassAnalyticsService(className);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Class analytics retrieved successfully",
        data: result,
    });
});

/**
 * Controller to get overall emotional analytics.
 */
export const getEmotionalAnalytics = catchAsync(async (req, res) => {
    const result = await getEmotionalAnalyticsService();
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Emotional analytics retrieved successfully",
        data: result,
    });
});

/**
 * Controller for an educator to assign a mentor to a student.
 */
export const assignMentor = catchAsync(async (req, res) => {
    const { studentId, mentorId } = req.body;
    const result = await assignMentorService(studentId, mentorId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Mentor assigned successfully",
        data: result,
    });
});

/**
 * Controller for an educator to unassign a mentor from a student.
 */
export const unassignMentor = catchAsync(async (req, res) => {
    const { menteeId, mentorId } = req.params;
    const result = await unassignMentorService(menteeId, mentorId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Mentor unassigned successfully",
        data: result,
    });
});

/**
 * Controller for an educator to get a student's profile.
 */
export const getStudentProfile = catchAsync(async (req, res) => {
    const { studentId } = req.params;
    const result = await getStudentProfileService(studentId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Student profile retrieved successfully",
        data: result,
    });
});

/**
 * Controller for an educator to update a student's profile.
 */
export const updateStudentProfile = catchAsync(async (req, res) => {
    const { studentId } = req.params;
    const result = await updateStudentProfileService(studentId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Student profile updated successfully",
        data: result,
    });
});

// student profemece

export const studentPerformanceDashboard = async (req, res) => {
  try {
    const data =
      await StudentPerformanceService.getStudentPerformanceDashboard();

    res.status(200).json({
      success: true,
      data
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// mentor permonce


export const fetchMentorDashboard = async (req, res) => {
    try {
        const dashboardData = await getMentorDashboard();
        res.status(200).json(dashboardData);
    } catch (error) {
        console.error('Error fetching mentor dashboard:', error);
        res.status(500).json({ error: 'Failed to fetch mentor dashboard' });
    }
};


//at rsk stydent


export const fetchStudentsAtRisk = async (req, res) => {
  try {
    const result = await getStudentsAtRisk();
    return res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching students at risk:", error);
    return res.status(500).json({ message: "Failed to fetch students at risk" });
  }
};


//
export const getAllMentors = catchAsync(async (req, res) => {
  const result = await getAllMentorservicess();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Mentors retrieved successfully",
    data: result,
  });
});

//notifictions
// notifications.controller.ts


export const getNotificationsController = async (req ,res) => {
  try {
    const notifications = await getAllNotifications();
    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export const markNotificationSeenController = async (req, res) => {
  const { id } = req.params;

  try {
    const updatedNotification = await markNotificationAsSeen(id);
    return res.status(200).json({ success: true, data: updatedNotification });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to update notification" });
  }
};

//sessions 
export const getAllSessionsController = async (req, res) => {
  try {
    const sessions = await getAllChatSessions();
    res.status(200).json({ success: true, sessions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};