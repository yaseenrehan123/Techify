import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
    out: './drizzle',
    schema: './src/drizzle/schema.ts',
    dialect: 'postgresql', // 'mysql' or 'sqlite'
    dbCredentials: {
        url: process.env.DATABASE_URL!,
    },
});