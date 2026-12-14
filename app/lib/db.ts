import "dotenv/config";

import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "../../src/prisma/contract.d.js";
import contractJson from "../../src/prisma/contract.json" with { type: "json" };

// Create the Prisma 8 contract
export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({ // Create the database client
  contract,
  url: process.env.DATABASE_URL!,
});

// Database helper function
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await db.connect();
    return true;
  } catch (error) {
    console.error("Database connection failed:", error);
    return false;
  }
}
