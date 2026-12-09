import { db } from "@/src/outdatedDrizzle/db";
import { users } from "@/src/outdatedDrizzle/schemaedSchema";

// import prisma from "@/lib/prisma";
async function main(): Promise<void> {
    const existingUsers = await db
        .select()
        .from(users)
    //const users = await prisma.user.findMany();

    console.log("USERS: ", existingUsers);
}
main()
    .catch((err: Error) => {
        throw new Error(err.message)
    })
    .finally(async () => {
        await db.$client.end()
    });