import "dotenv/config"; // optional if you want .env loaded automatically
import { db } from "@/src/drizzle/db";
import { user } from "@/src/drizzle/schema";

async function main(): Promise<void> {
    const existingUsers = await db.select().from(user);
    console.log("USERS:", existingUsers);
}

main()
    .catch((err: unknown) => {
        console.error("Full error:", err);
        if (err && typeof err === "object" && "cause" in err) {
            console.error("Underlying cause:", (err as { cause: unknown }).cause);
        }
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.$client?.end?.();
    });