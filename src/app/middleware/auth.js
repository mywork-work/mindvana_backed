import jwt from "jsonwebtoken";
import { prisma } from "../../shared/databaseConnection.js";
import httpStatus from "http-status";
import ApiError from "../../errors/ApiErrors.js";
import config from "../../config/index.js";

const authMiddleware = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
        return next(new ApiError(httpStatus.UNAUTHORIZED, "No token provided"));
    }

    try {
        const decoded = jwt.verify(token, config.jwt.JWT_SECRET);
        const user = await prisma.user.findUnique({
            where: {
                id: decoded.userId,
            },
        });

        if (!user) {
            return next(new ApiError(httpStatus.UNAUTHORIZED, "User not found"));
        }

        req.user = user;
        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return next(new ApiError(httpStatus.UNAUTHORIZED, "Invalid token"));
        }
        next(error);
    }
};

export default authMiddleware;
