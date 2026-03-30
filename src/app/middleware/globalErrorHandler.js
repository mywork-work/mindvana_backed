import { ZodError } from "zod";
import httpStatus from "http-status";

import handleZodError from "../../errors/handleZodError.js";
import ApiError from "../../errors/ApiErrors.js";
import  config  from "../../config/index.js";

const GlobalErrorHandler = (err, req, res, next) => {
  let statusCode = httpStatus.INTERNAL_SERVER_ERROR;
  let message = "Something went wrong!";
  let errorSources = [];

  if (err instanceof ZodError) {
    const simplified = handleZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources;
  } else if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [{ type: "ApiError", details: err.message }];
  } else if (config.DB_DRIVER === "prisma") {
    const prismaError = parsePrismaError(err);
    if (prismaError) {
      statusCode = prismaError.statusCode;
      message = prismaError.message;
      errorSources = prismaError.errorSources;
    }
  } else if (err instanceof SyntaxError) {
    statusCode = httpStatus.BAD_REQUEST;
    message = "Syntax error in request.";
    errorSources.push("Syntax Error");
  } else {
    message = err.message || "An unexpected error occurred!";
    errorSources.push("Unknown Error");
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    stack: config.NODE_ENV === "development" ? err.stack : undefined,
  });
};

export default GlobalErrorHandler;
