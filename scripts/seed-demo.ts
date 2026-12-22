import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });
import { clearDemoData, generateDemoData } from "../src/services/demo.service";

async function main() {
  const args = process.argv.slice(2);
  const countArg = args.find((a) => a.startsWith("--count="));
  const reset = args.includes("--reset");
  const clearOnly = args.includes("--clear");

  if (clearOnly) {
    const res = await clearDemoData();
    console.log("Cleared demo data:", res);
    return;
  }

  const count = countArg ? Number(countArg.split("=")[1]) : 200;
  console.log(`Seeding ${count} realistic demo shipments (reset=${reset})...`);
  const res = await generateDemoData(count, reset);
  console.log("Demo seed complete:", res);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
