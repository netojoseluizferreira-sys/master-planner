import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  // IMPORTANTE: Filtra apenas as tabelas master_* para NUNCA remover ou alterar tabelas do cacador-fichas!
  tablesFilter: ["master_*"],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
