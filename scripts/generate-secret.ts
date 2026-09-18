import { randomBytes } from "node:crypto";

console.log("\nAdd this to your .env file:\n");
console.log(`AUTH_SECRET="${randomBytes(32).toString("base64")}"\n`);
