"use server";
import { CreateUserFields, DeleteAccountConfirmationFields } from "@/lib/types";
//import prisma from "@/lib/prisma";
import { createClerkClient } from "@clerk/nextjs/server";
import { Post } from "@/lib/generated/prisma/client";
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db";
//import { bookmarks, comments, users, } from "@/src/drizzle/schema";
//import { user } from "@/src/outdatedDrizzle/schemaedSchema"
import { user } from "@/src/drizzle/schema"
import { eq } from "drizzle-orm";
const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export async function createUser(data: CreateUserFields): Promise<void> {
    const userRows = await db
        .select()
        .from(user)
        .where(eq(user.clerkId, data.clerkId))
        .limit(1)
    const foundUser = userRows[0]

    // const user = await prisma.user.findUnique({
    //     where: { clerkId: data.clerkId, }
    // });
    if (foundUser) {
        throw new Error("USER ALREADY EXISTS!")
    }
    const newUser = await db
        .insert(user)
        .values(data)
        .returning()
    // const newUser = await prisma.user.create({
    //     data: data
    // });
    console.log("NEW USER CREATED: ", newUser);

}
export async function deleteUser(data: DeleteAccountConfirmationFields): Promise<void> {
    const foundUser = await db.query.user.findFirst({
        where: { email: data.email },
        // with: {
        //     postsUserClerkId: true
        // }
    })

    // const user = await prisma.user.findUnique({
    //     where: { email: data.email },
    //     include: { posts: true }
    // });
    if (!foundUser) {
        throw new Error("USER DOES NOT EXIST!")
    }

    await db
        .delete(user)
        .where(eq(user.email, user.email))
    // await prisma.user.delete({
    //     where: { email: user.email }
    // });


    try {
        clerkClient.users.deleteUser(foundUser.clerkId);
    }
    catch (err) {
        throw new Error((err as Error).message)
    }
}