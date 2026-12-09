import { sql } from "drizzle-orm";
import { generateEmbedding } from "../ai";
import { FetchPostsBySemanticSearchFields, FetchPostsBySemanticSearchReturn, VectorSearchRow } from "../types";
//import { db } from "@/src/prisma/db";
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db"
function buildVectorSearchQuery(vectorLiteral: string, limitPlusOne: number, offset: number): Promise<VectorSearchRow[]> {
    const result = db.execute<VectorSearchRow>(sql`
    SELECT
      p.id,
      p.title,
      p.text,
      p."createdAt",
      p."updatedAt",
      p."userClerkId",
      u.username,
      (SELECT COUNT(*)::int FROM "Like" l WHERE l."postId" = p.id) AS "likesCount",
      (SELECT COUNT(*)::int FROM "Comment" c WHERE c."postId" = p.id) AS "commentsCount",
      1 - (p.vector <=> ${vectorLiteral}::vector) AS similarity
    FROM "Post" p
    JOIN "User" u ON p."userClerkId" = u."clerkId"
    WHERE p.vector IS NOT NULL
    ORDER BY p.vector <=> ${vectorLiteral}::vector ASC
    LIMIT ${limitPlusOne} OFFSET ${offset}
   `)
    return result
}

export async function fetchPostsBySemanticSearch({ query, limit, page }: FetchPostsBySemanticSearchFields) {
    const embedding = await generateEmbedding(query);
    const vectorLiteral: string = `${embedding.join(",")}`
    const offset = (page - 1) * limit

    const rows = await buildVectorSearchQuery(vectorLiteral, limit + 1, offset);
    //const rows = await db.query(sqlQuery);
    //const rows = await db.execute(sql`${sqlQuery}`)

    const hasMore: boolean = rows.length > 0
    const posts = hasMore ? rows.slice(0, limit) : rows
    const nextPage = hasMore ? page + 1 : null

    return {
        posts: posts,
        nextPage: nextPage
    }
}

