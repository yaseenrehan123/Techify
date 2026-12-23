import { db } from "@/src/outdatedDrizzle/db";
import { comments, likes, posts, users } from "@/src/outdatedDrizzle/schemaedSchema";

//import prisma from "@/lib/prisma";
async function main(): Promise<void> {
    await db.transaction(async (tx) => {
        await tx.delete(likes);
        await tx.delete(comments);
        await tx.delete(posts);
        await tx.delete(users);
    });

    // await prisma.like.deleteMany();
    // await prisma.comment.deleteMany();
    // await prisma.post.deleteMany();
    // await prisma.user.deleteMany();

    const remainingUsers = await db
        .select()
        .from(users)
    //const users = await prisma.user.findMany();

    console.log("DATABASE CLEARED!")
    console.log("USERS: ", remainingUsers);
}
main()
    .catch((err: Error) => {
        throw new Error(err.message)
    })
    .finally(async () => {
        await db.$client.end()
    });