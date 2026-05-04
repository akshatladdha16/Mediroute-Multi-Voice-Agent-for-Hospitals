import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Using session-mode pooler (port 5432 on pooler host) for DDL when direct is blocked
    url: process.env["SESSION_URL"] ?? process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"]!,
  },
});
