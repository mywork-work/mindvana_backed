import express from "express";
import { getAllMentors, getMentorStudentsToken, gettoken,getStudentActivityByStudentId, addNote, getNote, updateNote, deleteNote, getMyChatSessionsController, getMentorBookedSessionsController, MentorPerformanceController, MentorNotificationController, MentorJournalController, JournalCommentController, MentorStatsController, NoteController } from "./mentor.controller.js";
import authMiddleware from "../../middleware/auth.js";

const router = express.Router();

// Route to get all mentors - public, no token required
router.get("/", getAllMentors);
router.get("/token",authMiddleware,gettoken)
router.get("/student",authMiddleware,getMentorStudentsToken)
router.get(
  "/student/:studentId",
  authMiddleware,
  getStudentActivityByStudentId
);

router.post("/addNote",authMiddleware,addNote)
router.get("/noteList",authMiddleware,getNote)
router.patch("/notes:noteId", authMiddleware, updateNote
)
router.get("/sessions", authMiddleware, getMyChatSessionsController);
router.delete("/notes:noteId", authMiddleware, deleteNote)
router.get("/bookings", authMiddleware, getMentorBookedSessionsController)
router.get("/sucessRate",authMiddleware,MentorPerformanceController.getPerformanceScore)
router.get("/notifactions",authMiddleware,MentorNotificationController.getMyNotifications)
router.get("/assignJurel",authMiddleware,MentorJournalController.getMenteesJournals)
// Mentor posts a comment to a specific journal ID
router.patch('/journals/:journalId/comment', JournalCommentController.postComment);
router.get("/stats",authMiddleware,MentorStatsController.getMyStats)
router.delete('/notes/:id', NoteController.deleteNote);

export const mentorRoutes = router;
