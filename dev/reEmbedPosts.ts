// import prisma from "@/lib/prisma";
import { db } from "@/src/outdatedDrizzle/db";
import { generateEmbedding } from "../lib/ai";
import { sql } from "drizzle-orm";

async function main() {
    console.log("Fetching all posts to update vector embeddings...");
    const posts = await db.query.posts.findMany({
        columns: {
            id: true, title: true, text: true
        }
    })

    // const posts = await prisma.post.findMany({
    //     select: { id: true, title: true, text: true }
    // });

    for (const post of posts) {
        const textToEmbed = `${post.title} ${post.text}`;
        const embedding = await generateEmbedding(textToEmbed);
        const vectorString = `[${embedding.join(",")}]`;

        await db.execute(sql`
    UPDATE "Post"
    SET vector = ${vectorString}::vector
    WHERE id = ${post.id}
  `);
        //     await prisma.$executeRaw`
        //   UPDATE "Post"
        //   SET vector = ${vectorString}::vector
        //   WHERE id = ${post.id};
        // `;
        console.log(`Updated post: "${post.title}"`);
    }

    console.log("Re-indexing complete!");
}

main().catch(console.error);