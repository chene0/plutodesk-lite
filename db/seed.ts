/**
 * Run with: npx tsx db/seed.ts
 * Creates a single starter course for smoke testing.
 */
import { getDb } from "./index";
import { courses } from "./schema";

async function main() {
  await getDb().insert(courses).values({ name: "Sample Course", color: "#6366f1" });
  console.log("Seeded: Sample Course");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
