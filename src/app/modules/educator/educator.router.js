import express from "express";
import { getDashboardData,fetchStudentsAtRisk,getAllMentors, getClassAnalytics,fetchMentorDashboard, assignMentor,studentPerformanceDashboard, getStudentProfile, updateStudentProfile, unassignMentor, getEmotionalAnalytics, getNotificationsController, markNotificationSeenController, getAllSessionsController } from "./educator.controller.js";
import authMiddleware from "../../middleware/auth.js"; // Import the original authMiddleware

const router = express.Router();

// Route to get educator dashboard data - protected by general authentication
router.get("/classoverview",  getDashboardData);

// Route to get detailed analytics for a specific class
router.get("/class-analytics/:className", getClassAnalytics);

// Route to get overall emotional analytics
router.get("/emotional-analytics", getEmotionalAnalytics);

// Route for an educator to assign a mentor to a student
router.post("/assign-mentors", assignMentor);

// Route for an educator to unassign a mentor from a student
router.delete("/unassign-mentor/:menteeId/:mentorId", unassignMentor);

// Routes for an educator to manage a student's profile
router.get("/student-profile/:studentId", getStudentProfile);
router.patch("/student-profile/:studentId", updateStudentProfile);
router.get("/student-performance", studentPerformanceDashboard);
router.get('/mentor-performance', fetchMentorDashboard);
router.get("/riskStudent", fetchStudentsAtRisk);
router.get("/listMentor",getAllMentors)
router.get("/notifications",getNotificationsController)
router.put("/:id/seen", markNotificationSeenController);
router.get("/AllSessions", getAllSessionsController);
export const educatorRoutes = router;
