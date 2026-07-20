import { initFirestore } from "./services/databaseService.js";

async function seed() {
  console.log("Seeding database...");
  await initFirestore();
  console.log("Database seeded successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});