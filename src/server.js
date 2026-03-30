import { Server } from "http";
import config from "./config/index.js";
import app from "./app.js";
import { connectDB } from "./shared/databaseConnection.js";

let server;

async function startServer() {
  await connectDB();
  server = app.listen(config.port, "0.0.0.0", () => {
    console.log("Server is listening on 0.0.0.0:" + config.port);
  });
}


async function main() {
  await startServer();

  const exitHandler = () => {
    if (server) {
      server.close(() => {
        console.info("Server closed!");
        process.exit(1); 
      });
    } else {
      process.exit(1);
    }
  };

  process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    exitHandler();
  });

  process.on("unhandledRejection", (error) => {
    console.error("Unhandled Rejection:", error);
    exitHandler();
  });

  process.on("SIGTERM", () => {
    console.log("SIGTERM signal received. Shutting down gracefully...");
    exitHandler();
  });

  process.on("SIGINT", () => {
    console.log("SIGINT signal received. Shutting down gracefully...");
    exitHandler();
  });
}

main();
