import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const start = async () => {
  try {
    await connectDatabase();
    // await app.ready();

// console.log(app.printRoutes());
    await app.listen({
      port: Number(process.env.PORT) || 5000,
      host: "0.0.0.0",
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();