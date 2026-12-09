import seedData from "../json/testData.json";
import { db } from "@/src/outdatedDrizzle/db";
import {
    bookmarks,
    comments,
    likes,
    posts,
    viewedPosts,
    users,
} from "@/src/outdatedDrizzle/schemaedSchema";

interface SeedComment {
    authorIndex: number;
    text: string;
}

interface SeedPost {
    id: string;
    title: string;
    text: string;
    authorIndex: number;
    comments: SeedComment[];
    likedByIndices: number[];
}

interface SeedData {
    users: Array<{
        clerkId: string;
        email: string;
        username: string;
    }>;
    posts: SeedPost[];
}

const typedSeedData = seedData as SeedData;

async function main(): Promise<void> {
    // Clear existing data in dependency order
    await db.delete(viewedPosts);
    await db.delete(bookmarks);
    await db.delete(likes);
    await db.delete(comments);
    await db.delete(posts);
    await db.delete(users);

    console.log("Cleared database.");

    // 1. Create users and keep inserted rows
    const createdUsers: Array<typeof users.$inferSelect> = [];
    for (const userData of typedSeedData.users) {
        const [insertedUser] = await db.insert(users).values(userData).returning();
        if (!insertedUser) {
            throw new Error(`Failed to insert user ${userData.email}`);
        }
        createdUsers.push(insertedUser);
    }
    console.log(`Created ${createdUsers.length} users.`);

    // 2. Create posts, comments, and likes
    for (const postData of typedSeedData.posts) {
        const author = createdUsers[postData.authorIndex];
        if (!author) {
            throw new Error(`User at index ${postData.authorIndex} does not exist.`);
        }

        const [createdPost] = await db
            .insert(posts)
            .values({
                id: postData.id,
                title: postData.title,
                text: postData.text,
                userClerkId: author.clerkId,
            })
            .returning();

        if (!createdPost) {
            throw new Error(`Failed to insert post ${postData.id}`);
        }

        if (postData.comments.length > 0) {
            const commentRows = postData.comments.map((comment) => {
                const commentAuthor = createdUsers[comment.authorIndex];
                if (!commentAuthor) {
                    throw new Error(
                        `Comment user at index ${comment.authorIndex} does not exist.`
                    );
                }
                return {
                    text: comment.text,
                    postId: createdPost.id,
                    userClerkId: commentAuthor.clerkId,
                };
            });
            await db.insert(comments).values(commentRows);
        }

        for (const likedUserIdx of postData.likedByIndices) {
            const likedUser = createdUsers[likedUserIdx];
            if (!likedUser) {
                throw new Error(`Like user at index ${likedUserIdx} does not exist.`);
            }

            await db.insert(likes).values({
                postId: createdPost.id,
                userClerkId: likedUser.clerkId,
            });
        }
    }

    // 3. Query summary using a distinct local name (`seededUsers`)
    const seededUsers = await db.select().from(users);
    const seededPosts = await db.select().from(posts);
    const seededComments = await db.select().from(comments);
    const seededLikes = await db.select().from(likes);

    console.log("\nDATABASE SEEDED SUCCESSFULLY!");
    console.log(`- Users created: ${seededUsers.length}`);
    console.log(`- Posts created: ${seededPosts.length}`);
    console.log(`- Comments created: ${seededComments.length}`);
    console.log(`- Likes created: ${seededLikes.length}\n`);
    console.log("USERS: ", seededUsers);
}

main()
    .catch((err: Error) => {
        console.error("Error seeding database:", err);
        throw new Error(err.message);
    })
    .finally(async () => {
        await db.$client.end();
    });