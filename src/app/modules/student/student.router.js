import express from "express";
import { 
    createCheckIn, 
    getCheckIns, 
    getCheckIn, 
    updateCheckIn, 
    deleteCheckIn,
    assignMentor,
    getMentors,
    removeMentor,
    getMentees,
    createGame,
    getGames,
    getGame,
    updateGame,
    deleteGame,
    createJournal,
    getJournals,
    getJournal,
    updateJournal,
    deleteJournal,
    createImpulseScenario,
    fetchShuffledScenarios,
    recordImpulseResult,
    createMisinterpretedScenario,
    fetchRandomScenario,
    deleteMisinterpretedScenario,
    updateMisinterpretedScenario,
    createGroupProjectScenario,
    deleteGroupProjectScenarioController,
    updateGroupProjectScenarioController,
    fetchRandomGroupProjectScenario,
    submitGroupProjectResult,
    misinResult,
    createScenario,
    getAllScenarios,
    getShuffledScenario,
    getScenarioById,
    updateGround,
    deleteGroup,
    createDigitalcontroller,
    getAllDigitalcontroller,
    getShuffledDigitalcontroller,
    updateDigitalController,
    deleteDigitalController,
    submitGroundController,
    submitDigitalController,
    getAllimpluscontroller,
    updateImpluseController,
    deleteImpluseController,
    getAllmincontroller,
    getAllGroupedcontroller,
    saveGameVisibility,
    getGameVisibility,
    getStudentGamesVisibility,
    createBooking,
    getMyScheduledSessions,
    getList,
    getMyComplaints,
    StudentPerformanceController
} from "./student.controller.js";
import authMiddleware from "../../middleware/auth.js";
import { uploadSingleImage } from "../../middleware/multer.js";
import { updateImplus } from "./student.service.js";


const router = express.Router();

// Check-in routes
router.post("/check-in", authMiddleware, createCheckIn);
router.get("/check-ins", authMiddleware, getCheckIns);
router.get("/check-in/:id", authMiddleware, getCheckIn);
router.put("/check-in/:id", authMiddleware, updateCheckIn);
router.delete("/check-in/:id", authMiddleware, deleteCheckIn);

// Mentor routes
router.post("/mentors", authMiddleware, assignMentor);
router.get("/mentors", authMiddleware, getMentors);
router.delete("/mentors/:mentorId", authMiddleware, removeMentor);

// Mentee routes
router.get("/mentees", authMiddleware, getMentees);

// Game routes
router.post("/games", authMiddleware, createGame);
router.get("/games", authMiddleware, getGames);
router.get("/games/:id", authMiddleware, getGame);
router.patch("/games/:id", authMiddleware, updateGame);
router.delete("/games/:id", authMiddleware, deleteGame);

// Journal routes
router.post("/journals", authMiddleware, uploadSingleImage('image'), createJournal);
router.get("/journals", authMiddleware, getJournals);
router.get("/journals/:id", authMiddleware, getJournal);
router.patch("/journals/:id", authMiddleware, updateJournal);
router.delete("/journals/:id", authMiddleware, deleteJournal);

//game routers
router.post("/impluse",createImpulseScenario)
router.get("/impluse",fetchShuffledScenarios)
router.post("/impulse-result",authMiddleware, recordImpulseResult);
//.game 2 ...................
router.post("/Misin-text",createMisinterpretedScenario)
router.get("/Misin-text",fetchRandomScenario)
router.put("/Misin-text/:id", updateMisinterpretedScenario);      // Update by ID
router.delete("/Misin-text/:id", deleteMisinterpretedScenario);

// game 3
router.post("/groupGame",createGroupProjectScenario)
router.get("/groupGame", fetchRandomGroupProjectScenario); // Get shuffled
router.get("/AllgroupGame",getAllGroupedcontroller )
router.put("/groupGame/:id", updateGroupProjectScenarioController); // Update
router.delete("/groupGame/:id", deleteGroupProjectScenarioController); // Delete
router.post("/groupResult",authMiddleware,submitGroupProjectResult)
router.post("/MisinResult",authMiddleware,misinResult)
//game 5......................................//
router.post("/Bystander", createScenario);
router.get("/Bystander", getAllScenarios);
router.get("/Bystander/shuffle", getShuffledScenario);
router.get("/Bystander/:id", getScenarioById);
router.patch("/Bystander/:id", updateGround);
router.delete("/Bystander/:id", deleteGroup);
//.....new digital game...................

router.post("/digital", createDigitalcontroller);
router.get("/digital", getAllDigitalcontroller);
router.get("/digital/shuffle", getShuffledDigitalcontroller);
router.patch("/digital/:id", updateDigitalController);
router.delete("/digital/:id", deleteDigitalController);
router.post("/groupResult",authMiddleware,submitGroundController)
router.post("/digitalResult",authMiddleware,submitDigitalController)
router.get("/allImplus", getAllimpluscontroller);
router.get("/allmin", getAllmincontroller);
router.patch("/implus/:id", updateImpluseController);
router.delete("/implus/:id", deleteImpluseController);

//.................visibilty,.............
router.post("/admin/games/:gameName/visibility", saveGameVisibility);
router.get("/admin/games/:gameName/visibility", getGameVisibility);

// Student
router.get("/student/games/",authMiddleware, getStudentGamesVisibility);
router.post("/book", authMiddleware, createBooking);
router.get("/my-bookings", authMiddleware, getMyScheduledSessions)


router.get('/Complaints',getList);
router.get('/MyComplaints',authMiddleware,getMyComplaints);

router.get("/scuccessRate",authMiddleware,StudentPerformanceController.getMyDashboard)
export const studentRoutes = router;