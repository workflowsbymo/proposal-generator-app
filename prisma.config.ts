import "dotenv/config";
import { defineConfig } from "prisma/config";

// The Prisma CLI doesn't read .env on its own in v7, hence the import above.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Migrations run over the session-mode connection; the app runs over the
    // pooled one. Falls back to DATABASE_URL when there's no separate direct URL.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
