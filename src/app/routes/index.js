import express from "express";
import { userRoutes } from "../modules/User/userRouter.js";
import { studentRoutes } from "../modules/student/student.router.js";
import { mentorRoutes } from "../modules/mentor/mentor.router.js";
import { educatorRoutes } from "../modules/educator/educator.router.js";
import { messageRoutes } from "../modules/message/messageRouter.js";

const router = express.Router();

const moduleRoutes = [
  { path: "/users", route: userRoutes },
  { path: "/students", route: studentRoutes },
  { path: "/mentors", route: mentorRoutes },
  { path: "/educators", route: educatorRoutes },
  { path: "/messages", route: messageRoutes },
];

moduleRoutes.forEach(route => router.use(route.path, route.route));

export default router;
