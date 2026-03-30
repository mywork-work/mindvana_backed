import admin from "firebase-admin";
import path from "path";
import { fileURLToPath } from "url";

// Since we are using ES modules, __dirname is not available directly.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
  const serviceAccountPath = path.join(__dirname, '../config/firebase-service-account-key.json.json');
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccountPath),
  });

  console.log("Firebase Admin SDK initialized successfully.");

} catch (error) {
  console.error("Error initializing Firebase Admin SDK:", error.message);
  // We can choose to exit the process if Firebase is critical
  // process.exit(1);
}

export default admin;
