import ApiError from "../utils/ApiError.js";

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate field value";
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((error) => error.message)
      .join(", ");
  }

  const isDevelopment = process.env.NODE_ENV === "development";

  if (statusCode >= 500 && !isDevelopment) {
    message = "Internal server error";
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: err.errors instanceof Array ? err.errors : [],
    ...(isDevelopment && { stack: err.stack }),
  });
};
