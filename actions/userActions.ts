"use server";
import { CreateUserFields, DeleteAccountConfirmationFields, EnsureUserInDbFields } from "@/lib/types";
//import prisma from "@/lib/prisma";
import { createClerkClient } from "@clerk/nextjs/server";
import { Post } from "@/lib/generated/prisma/client";
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db";
//import { bookmarks, comments, users, } from "@/src/drizzle/schema";
//import { user } from "@/src/outdatedDrizzle/schemaedSchema"
import { user } from "@/src/drizzle/schema"
import { eq } from "drizzle-orm";
import { generateFromEmail } from "unique-username-generator";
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
        await clerkClient.users.deleteUser(foundUser.clerkId);
    }
    catch (err) {
        throw new Error((err as Error).message)
    }
}

export async function ensureUserInDb({ clerkId }: EnsureUserInDbFields) {
    if (!clerkId) {
        console.log("No clerk id, User not logged in! ensureUserInDb returns");
        return
        //throw new Error("")
    }
    const existingUserRows = await db
        .select()
        .from(user)
        .where(eq(user.clerkId, clerkId))
        .limit(1)
    const existingUser = existingUserRows[0]
    if (existingUser) {
        console.log("User Found In Db!", existingUser)
        return
    }
    const clerkUser = await clerkClient.users.getUser(clerkId); //clerk user would exist, otherwise clerkId would be null

    const primaryEmail = clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

    const githubAccount = clerkUser.externalAccounts.find(
        (acc) => acc.provider?.includes("github")
    ) ?? clerkUser.externalAccounts[0];

    let email = primaryEmail;
    if (!email || email.includes("placeholder.com")) {
        email = githubAccount?.emailAddress ?? `${clerkId}@placeholder.local`;
    }

    const rawUsername =
        clerkUser.username ||
        githubAccount?.username ||
        (clerkUser.firstName ? `${clerkUser.firstName}${clerkUser.lastName ?? ""}` : null);

    const username =
        rawUsername ||
        (email.includes("@placeholder.local")
            ? `user_${clerkId.slice(-6)}`
            : generateFromEmail(email, { randomDigits: 4 }));

    const newAccount = await db
        .insert(user)
        .values({
            clerkId: clerkId,
            username: username,
            email: email,
            updatedAt: new Date(),
        })
        .onConflictDoNothing({ target: user.clerkId })
        .returning()

    console.log("Account Synced!", newAccount)

}