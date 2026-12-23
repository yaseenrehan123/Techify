"use server";
import { BookmarkPostFields, CreateCommentFields, CreatePostFields, DeleteCommentFields, EditCommentFields, FeedType, FetchCommentsFromPostFields, FetchPostFields, GetPostByIdFields, LikePostFields, PostUserActionFields, PostWithRelations } from "@/lib/types";
//import prisma from "@/lib/prisma";
import { Post } from "@/lib/generated/prisma/client";
import createCommentSchema from "@/schemas/createCommentSchema";
import { generateEmbedding } from "@/lib/ai";
import { getOrSetCache } from "@/lib/redis";
import { cache } from "react";
//import { db } from "@/src/prisma/db"
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db";
//import { bookmark, comment, like, posts, users, viewedPosts } from "@/src/outdatedDrizzle/schemaedSchema";
import { bookmark, comment, like, post, user, viewedPost } from "@/src/drizzle/schema"
import { and, eq } from "drizzle-orm";
import { buildPostsCacheKey } from "@/lib/posts/cache";
import { fetchFilteredPosts, fetchViewedPosts } from "@/lib/posts/feeds";
import { fetchPostsBySemanticSearch } from "@/lib/posts/searchPosts";
import { hydrateUserPostFlags } from "@/lib/posts/hydrate";
export async function createPost(data: CreatePostFields) {
    //const user = await db.orm.public.User.where({ clerkId: data.userClerkId }).first();
    const rows = await db
        .select()
        .from(user)
        .where(eq(user.clerkId, data.userClerkId))
        .limit(1)
    const foundUser = rows[0]
    if (!foundUser) {
        throw new Error("USER DOES NOT EXIST!")
    }

    const posts = await db.
        insert(post)
        .values({
            title: data.title,
            text: data.text,
            userClerkId: data.userClerkId,
        })
        .returning();
    // const post = await db.orm.public.Post.create({
    //     data: data
    // })

    console.log("POST CREATED: ", posts);
}
/*
export async function fetchPosts({ page, limit, filters, currentUserId, query }: FetchPostFields) {
    const trimmedQuery = query?.trim() ?? "";
    const feedType: FeedType = filters?.feed ?? "latest";

    // Personal feeds depend directly on currentUserId
    if (!trimmedQuery && (feedType === "viewed" || feedType === "bookmarked")) {
        if (!currentUserId) {
            return { posts: [], nextPage: null };
        }
        // Keep your viewed/bookmarked Prisma logic here (or cache per userClerkId)
    }
    const filterKey = [
        `feed=${feedType}`,
        `clerk=${filters?.clerkId ?? ""}`,
        `post=${filters?.postId ?? ""}`,
        `q=${encodeURIComponent(trimmedQuery)}`
    ].join(":");
    const cacheKey: string = `fetchPosts:${filterKey}:limit=${limit}:page=${page}`
    try {
        const cachedPayload = await getOrSetCache({
            key: cacheKey,
            ttlSeconds: 300,
            fetcher: async () => {
                if (query && query.trim() !== "") {
                    const embedding = await generateEmbedding(query);
                    const vectorString = `[${embedding.join(",")}]`;
                    const offset = (page - 1) * limit;

                    // Clean raw SQL query without nested queryRaw calls
                    //const posts = await prisma.$queryRaw<any[]>`
                    const isLikedExpr = currentUserId
                        ? db.raw.sql`EXISTS(SELECT 1 FROM "Like" l WHERE l."postId" = p.id AND l."userClerkId" = ${currentUserId})`
                        : db.raw.sql`false`;

                    const isBookMarkedExpr = currentUserId
                        ? db.raw.sql`EXISTS(SELECT 1 FROM "Bookmark" b WHERE b."postId" = p.id AND b."userClerkId" = ${currentUserId})`
                        : db.raw.sql`false`;
                    const hasUser = Boolean(currentUserId);
                    const userIdParam = currentUserId ?? "";
                    const rawQuery = db.raw.sql`
  SELECT
    p.id,
    p.title,
    p.text,
    p."createdAt",
    p."updatedAt",
    p."userClerkId",
    u.username,
    (SELECT COUNT(*)::int FROM "Like" l WHERE l."postId" = p.id) AS "likesCount",
    (SELECT COUNT(*)::int FROM "Comment" c WHERE c."postId" = p.id) AS "commentCount",
    CASE
      WHEN ${hasUser} THEN EXISTS(
        SELECT 1 FROM "Like" l
        WHERE l."postId" = p.id AND l."userClerkId" = ${userIdParam}
      )
      ELSE false
    END AS "isLiked",
    CASE
      WHEN ${hasUser} THEN EXISTS(
        SELECT 1 FROM "Bookmark" b
        WHERE b."postId" = p.id AND b."userClerkId" = ${userIdParam}
      )
      ELSE false
    END AS "isBookMarked",
    1 - (p.vector <=> ${vectorString}::vector) AS similarity
  FROM "Post" p
  JOIN "User" u ON p."userClerkId" = u."clerkId"
  WHERE p.vector IS NOT NULL
  ORDER BY p.vector <=> ${vectorString}::vector ASC
  LIMIT ${limit + 1} OFFSET ${offset}
`
                        .returnsRow({
                            id: "pg/text@1",
                            title: "pg/text@1",
                            text: "pg/text@1",
                            createdAt: "pg/timestamptz-date@1",
                            updatedAt: "pg/timestamptz-date@1",
                            userClerkId: "pg/text@1",
                            username: "pg/text@1",
                            likesCount: "pg/int4@1",
                            commentCount: "pg/int4@1",
                            isLiked: "pg/bool@1",
                            isBookMarked: "pg/bool@1",
                            similarity: "pg/float8@1",
                        })
                        .build();
                    const posts = await db.query(rawQuery);
                    const hasMore = posts.length > limit;
                    if (hasMore) posts.pop();

                    const nextPage = hasMore ? page + 1 : null;
                    return { posts, nextPage };
                }

                const feedType: FeedType = filters?.feed ?? "latest";

                if (feedType === "viewed") {
                    if (!currentUserId) {
                        return { posts: [], nextPage: null };
                    }

                    try {
                        // const viewedEntries = await prisma.viewedPost.findMany({
                        //     skip: (page - 1) * limit,
                        //     take: limit + 1,
                        //     orderBy: { createdAt: 'desc' },
                        //     where: { userClerkId: currentUserId },
                        //     include: {
                        //         post: {
                        //             include: {
                        //                 _count: { select: { like: true, comment: true } },
                        //                 // like: currentUserId ? {
                        //                 //     where: { userClerkId: currentUserId },
                        //                 //     select: { userClerkId: true }
                        //                 // } : false,
                        //                 user: { select: { username: true } },
                        //                 // bookmark: currentUserId ? {
                        //                 //     where: { userClerkId: currentUserId },
                        //                 //     select: { userClerkId: true }
                        //                 // } : false,
                        //             }
                        //         }
                        //     }
                        // });
                        const viewedEntries = await db.orm.public.ViewedPost
                            .where({ userClerkId: currentUserId })
                            .orderBy((v) => v.createdAt.desc())
                            .offset((page - 1) * limit)
                            .limit(limit + 1)
                            .all();

                        const hasMore = viewedEntries.length > limit;
                        const pageEntries = hasMore ? viewedEntries.slice(0, limit) : viewedEntries;
                        const nextPage = hasMore ? page + 1 : null;

                        const postIds = pageEntries.map((entry) => entry.postId);
                        if (postIds.length === 0) {
                            return { posts: [], nextPage: null };
                        }

                        const posts = await db.orm.public.Post
                            .where((p) => p.id.in(postIds))
                            .all();

                        // Fetch usernames if needed
                        const userClerkIds = [...new Set(posts.map((p) => p.userClerkId))];
                        const users = await db.orm.public.User
                            .where((u) => u.clerkId.in(userClerkIds))
                            .all();

                        const userMap = new Map(users.map((u) => [u.clerkId, u.username]));

                        // Preserve viewed order
                        const postMap = new Map(posts.map((p) => [p.id, p]));
                        const formattedPosts = pageEntries
                            .map((entry) => {
                                const post = postMap.get(entry.postId);
                                if (!post) return null;
                                return {
                                    ...post,
                                    username: userMap.get(post.userClerkId) ?? "",
                                    likesCount: 0,
                                    commentCount: 0,
                                };
                            })
                            .filter((p): p is NonNullable<typeof p> => p !== null);

                        //const nextPage = hasMore ? page + 1 : null;
                        return { posts: formattedPosts, nextPage };
                    } catch (err) {
                        throw new Error((err as Error).message);
                    }
                }



                let queryBuilder = db.orm.public.Post;

                if (filters?.clerkId) {
                    queryBuilder = queryBuilder.where({ userClerkId: filters.clerkId });
                }

                if (filters?.postId) {
                    queryBuilder = queryBuilder.where({ id: filters.postId });
                }
                if (filters?.feed === "bookmarked") {
                    if (!currentUserId) {
                        return { posts: [], nextPage: null };
                    }

                    const bookmark = await db.orm.public.Bookmark
                        .where({ userClerkId: currentUserId })
                        .all();

                    const bookmarkedPostIds = bookmark.map((b) => b.postId);
                    if (bookmarkedPostIds.length === 0) {
                        return { posts: [], nextPage: null };
                    }
                    queryBuilder = queryBuilder.where((p) => p.id.in(bookmarkedPostIds));
                }
                const orderedQuery =
                    feedType === "popular"
                        ? queryBuilder.orderBy((p) => p.createdAt.desc()) // replace with relation count if exposed on p in your RC build
                        : feedType === "explore"
                            ? queryBuilder.orderBy((p) => p.createdAt.desc()) // replace with relation count if exposed on p in your RC build
                            : queryBuilder.orderBy((p) => p.createdAt.desc());

                try {
                    const rawPosts = await orderedQuery
                        .offset((page - 1) * limit)
                        .limit(limit + 1)
                        .include("like", (like) => like.count())
                        .include("comment", (comment) => comment.count())
                        .all();

                    const hasMore = rawPosts.length > limit;
                    const posts = hasMore ? rawPosts.slice(0, limit) : rawPosts;

                    const formattedPosts = posts.map((post) => ({
                        ...post,
                        // isLiked: post.like ? post.like.length > 0 : false,
                        likesCount: post._count.like,
                        commentCount: post._count.comment,
                        // like: undefined,
                        // _count: undefined,
                        // username: post.user.username,
                        // isBookMarked: post.bookmark ? post.bookmark.length > 0 : false
                    }));

                    if (hasMore) {
                        formattedPosts.pop(); // Fixed: pop from formattedPosts instead of raw posts
                    }

                    const nextPage = hasMore ? page + 1 : null;

                    return { posts: formattedPosts, nextPage };
                } catch (err) {
                    throw new Error((err as Error).message);
                }
            }
        })

        if (!currentUserId || cachedPayload.posts.length === 0) {
            return {
                posts: cachedPayload.posts.map((p: any) => ({
                    ...p,
                    isLiked: false,
                    isBookMarked: false,
                })),
                nextPage: cachedPayload.nextPage,
            };
        }

        const postIds = cachedPayload.posts.map((p: any) => p.id);
        const [userLikes, userBookmark] = await Promise.all([
            prisma.like.findMany({
                where: { userClerkId: currentUserId, postId: { in: postIds } },
                select: { postId: true },
            }),
            prisma.bookmark.findMany({
                where: { userClerkId: currentUserId, postId: { in: postIds } },
                select: { postId: true },
            }),
        ]);
        const likedSet = new Set(userLikes.map((l) => l.postId));
        const bookmarkedSet = new Set(userBookmark.map((b) => b.postId));

        return {
            posts: cachedPayload.posts.map((p: any) => ({
                ...p,
                isLiked: likedSet.has(p.id),
                isBookMarked: bookmarkedSet.has(p.id),
            })),
            nextPage: cachedPayload.nextPage,
        };
    }
    catch (e: any) {
        throw new Error((e as Error).message)
    }

}*/
export async function fetchPosts({
    page,
    limit,
    filters,
    currentUserId,
    query,
}: FetchPostFields) {
    const trimmedQuery = query?.trim() ?? "";
    const feedType: FeedType = filters?.feed ?? "latest";

    if (!trimmedQuery && (feedType === "viewed" || feedType === "bookmarked") && !currentUserId) {
        return { posts: [], nextPage: null };
    }

    const cacheKey = buildPostsCacheKey({
        filters,
        trimmedQuery,
        limit,
        page,
    });

    try {
        const cachedPayload = await getOrSetCache({
            key: cacheKey,
            ttlSeconds: 300,
            fetcher: async () => {
                if (trimmedQuery) {
                    return fetchPostsBySemanticSearch({ query: trimmedQuery, page, limit });
                }

                if (feedType === "viewed") {
                    return fetchViewedPosts({ currentUserId, page, limit });
                }

                return fetchFilteredPosts({
                    filters,
                    currentUserId,
                    page,
                    limit,
                });
            },
        });

        const posts = await hydrateUserPostFlags(cachedPayload.posts, currentUserId);

        return {
            posts,
            nextPage: cachedPayload.nextPage,
        };
    } catch (err) {
        throw new Error("Failed to fetch posts", { cause: err });
    }
}
export async function likePost({ clerkId, postId }: LikePostFields) {
    if (!clerkId || !postId) {
        throw new Error(`CLERK ID OR POST ID NULL! ${clerkId} , ${postId}`)
    }
    try {
        const rows = await db.
            select()
            .from(like)
            .where(
                and(
                    eq(like.userClerkId, clerkId),
                    eq(like.postId, postId)
                )
            )
            .limit(1)
        const existingLike = rows[0] ?? null
        console.log("Clerk Id: ", clerkId, "PostId: ", postId);
        const [targetUser, targetPost] = await Promise.all([
            db.select({ clerkId: user.clerkId }).from(user).where(eq(user.clerkId, clerkId)).limit(1),
            db.select({ id: post.id }).from(post).where(eq(post.id, postId)).limit(1),
        ]);

        if (!targetUser[0]) {
            throw new Error(`User not found for clerkId: ${clerkId}`);
        }

        if (!targetPost[0]) {
            throw new Error(`Post not found for postId: ${postId}`);
        }

        // const existingLike = await prisma.like.findUnique({
        //     where: {
        //         userClerkId_postId: {
        //             userClerkId: clerkId,
        //             postId: postId,
        //         }
        //     }
        // });
        if (existingLike) {
            await db
                .delete(like)
                .where(
                    and(
                        eq(like.userClerkId, clerkId),
                        eq(like.postId, postId)
                    )
                )

            // await prisma.like.delete({
            //     where: {
            //         userClerkId_postId: {
            //             userClerkId: clerkId,
            //             postId: postId,
            //         }
            //     }
            // });
            return { isLiked: false }
        }

        const newLike = await db
            .insert(like)
            .values({
                userClerkId: clerkId,
                postId: postId
            })
            .returning()
        console.log("New Like: ", newLike)
        // const like = await prisma.like.create({
        //     data: {
        //         userClerkId: clerkId,
        //         postId: postId
        //     }
        // });

        return { isLiked: true }
    }
    catch (err) {
        throw new Error((err as Error).message)
    }

}

export async function getPostById({ currentUserId, postId }: GetPostByIdFields) {
    if (!postId) {
        throw new Error(`USERID OR POSTID NULL IN getPostById! ${currentUserId} ${postId}`)
    }
    try {
        const cacheKey: string = `getPostById:id=${postId}`
        const post = await getOrSetCache({
            key: cacheKey,
            ttlSeconds: 300,
            fetcher: async () => {
                const post = db.query.post.findFirst({
                    where: { id: postId },
                    with: {
                        user: {
                            columns: {
                                username: true
                            }
                        },
                        // likes: {
                        //     columns: {}
                        // }
                    },
                    extras: {
                        likesCount: () => db.$count(like, eq(like.postId, postId)),
                        commentsCount: () => db.$count(comment, eq(comment.postId, postId))
                    }
                });


                // const post = await prisma.post.findUnique({
                //     where: { id: postId },
                //     include: {
                //         _count: {
                //             select: { like: true, comment: true }
                //         },
                //         // like: currentUserId ? { where: { userClerkId: currentUserId }, select: { userClerkId: true } } : false,
                //         user: { select: { username: true } },
                //         //  bookmark: currentUserId ? { where: { userClerkId: currentUserId }, select: { userClerkId: true } } : false
                //     }
                // });
                return post;
            }
        })
        // if (!cachedPayload) {
        //     return null
        // }
        let isLiked = false
        let isBookmarked = false
        if (currentUserId) {
            const [userLike, userBookmark] = await Promise.all([
                db.query.like.findFirst({
                    where: { userClerkId: currentUserId, postId: postId },
                    columns: { postId: true }
                }),
                db.query.bookmark.findFirst({
                    where: { userClerkId: currentUserId, postId: postId },
                    columns: { postId: true }
                })


                // prisma.like.findFirst({
                //     where: { userClerkId: currentUserId, postId: postId },
                //     select: { postId: true }
                // }),
                // prisma.bookmark.findFirst({
                //     where: { userClerkId: currentUserId, postId: postId },
                //     select: { postId: true }
                // }),
            ])
            isLiked = Boolean(userLike)
            isBookmarked = Boolean(userBookmark)
        }


        const formattedPost = {
            ...post,
            likesCount: post?.likesCount,
            commentCount: post?.commentsCount,
            //isLiked: post?.like ? post.like.length > 0 : false,
            isLiked: isLiked,
            _count: undefined,
            like: undefined,
            username: post?.user?.username,
            //isBookMarked: post?.bookmark ? post.bookmark.length > 0 : false,
            isBookMarked: isBookmarked
        };

        return formattedPost;
        // return {
        //     ...cachedPayload,
        //     isLiked,
        //     isBookmarked
        // }
    }
    catch (e: any) {
        throw new Error((e as Error).message)
    }

}

export async function createComment(data: CreateCommentFields) {
    try {
        const parsed = createCommentSchema.safeParse(data);
        if (!parsed.success) {
            throw new Error(parsed.error.message);
        }

        const { postId, clerkId, text } = parsed.data

        const postRows = await db
            .select()
            .from(post)
            .where(eq(post.id, postId))
            .limit(1)
        const foundPosts = postRows[0]
        // const post = await prisma.post.findUnique({
        //     where: { id: postId }
        // });

        if (!foundPosts) { throw new Error(`POST DOES NOT EXIST! ${postId}`) }

        await db
            .insert(comment)
            .values({
                userClerkId: clerkId,
                postId: postId,
                text: text
            })
        // .returning()
        // const comment = await prisma.comment.create({
        //     data: {
        //         userClerkId: clerkId,
        //         postId: postId,
        //         text: text
        //     }
        // });
    }
    catch (err) {
        throw new Error((err as Error).message)
    }
}

export async function fetchCommentsFromPost({ page, limit, postId, userId }: FetchCommentsFromPostFields) {
    const cacheKey: string = `postComment:${postId}:page=${page}:limit=${limit}`
    try {
        const cachedPayload = await getOrSetCache({
            key: cacheKey,
            ttlSeconds: 300,
            fetcher: async () => {
                const comments = await db.query.comment.findMany({
                    where: { postId: postId },
                    orderBy: {
                        createdAt: "desc"
                    },
                    with: {
                        user: {
                            columns: {
                                clerkId: true,
                                username: true
                            }
                        }
                    },
                    offset: Math.max(0, (page - 1) * limit),
                    limit: limit + 1,
                })
                // const comment = await prisma.comment.findMany({
                //     where: { postId: postId },
                //     skip: (page - 1) * limit,
                //     take: limit + 1,
                //     orderBy: {
                //         createdAt: "desc"
                //     },
                //     include: {
                //         user: {
                //             select: { clerkId: true, username: true }
                //         }
                //     }

                // });
                if (!comments) {
                    return { comments: [], nextPage: null }
                }
                const hasMore = comments.length > limit
                if (hasMore) {
                    comments.pop()
                }

                const nextPage = hasMore ? page + 1 : null

                const formattedComment = comments.map((comment) => ({
                    ...comment,
                    username: comment.user?.username,
                }));

                return { comments: formattedComment, nextPage }
            }
        })
        const commentsForUser = cachedPayload.comments.map((comment) => ({
            ...comment,
            isByUser: comment.user?.clerkId === userId,
            username: comment.username ?? "",
            user: undefined,
        }))
        return {
            comments: commentsForUser,
            nextPage: cachedPayload.nextPage
        }

    }
    catch (e) {
        throw new Error((e as Error).message)
    }
}
export async function editComment({ clerkId, commentId, text }: EditCommentFields): Promise<void> {
    if (!clerkId || !commentId) {
        throw new Error(`Clerk Id Or Comment Id Is Null! ClerkId:${clerkId} CommentId:${commentId}`)
    };
    const commentRows = await db
        .select()
        .from(comment)
        .where(
            and(
                eq(comment.id, commentId),
                eq(comment.userClerkId, clerkId)
            )
        ).limit(1)
    const foundComment = commentRows[0]
    // const comment = await prisma.comment.findUnique({ where: { id: commentId, userClerkId: clerkId } })
    if (!foundComment) {
        throw new Error(`Comment Not Found! ClerkId:${clerkId} CommentId:${commentId}`)
    }
    await db
        .update(comment)
        .set({
            text: text
        })
        .where(eq(comment.id, comment.id))
    // await prisma.comment.update({
    //     where: { id: comment.id },
    //     data: {
    //         text: text
    //     }
    // });
}

export async function toggleBookmark({ clerkId, postId }: BookmarkPostFields) {
    if (!clerkId || !postId) {
        throw new Error(`CLERK ID OR POST ID NULL! ${clerkId}, ${postId}`);
    }

    try {
        const existingBookmarkRows = await db
            .select()
            .from(bookmark)
            .where(
                and(
                    eq(bookmark.userClerkId, clerkId),
                    eq(bookmark.postId, postId)
                )
            )
            .limit(1)
        const existingBookmark = existingBookmarkRows[0]
        console.log("Existing Bookmark: ", existingBookmark)
        // const existingBookmark = await prisma.bookmark.findUnique({
        //     where: {
        //         userClerkId_postId: { userClerkId: clerkId, postId }
        //     }
        // });

        if (existingBookmark) {
            await db
                .delete(bookmark)
                .where(
                    and(
                        eq(bookmark.userClerkId, clerkId),
                        eq(bookmark.postId, postId)
                    )
                )
            // await prisma.bookmark.delete({
            //     where: {
            //         userClerkId_postId: { userClerkId: clerkId, postId }
            //     }
            // });
            return { isBookmarked: false };
        }

        const newBookmark = await db.
            insert(bookmark)
            .values({
                userClerkId: clerkId,
                postId: postId
            })
            .returning()
        // await prisma.bookmark.create({
        //     data: { userClerkId: clerkId, postId }
        // });
        console.log("Created Bookmark", newBookmark)
        return { isBookmarked: true };
    } catch (err) {
        throw new Error((err as Error).message);
    }
}
export async function addToViewedPosts({ clerkId, postId }: PostUserActionFields) {
    if (!clerkId || !postId) {
        throw new Error(`CLERK ID OR POST ID NULL! ${clerkId}, ${postId}`);
    }

    try {
        // Ensure the User record exists before referencing userClerkId
        // Replace 'user' with proper values if available, or fetch from Clerk SDK on the server
        const usersRow = await db
            .select()
            .from(user)
            .where(eq(user.clerkId, clerkId))
            .limit(1)
        const foundUser = usersRow[0]
        if (foundUser) {
            console.log("User Does Not Esxist In addToViewedPosts. No History Maintained!")
            return
        }
        // await db
        //     .insert(users)
        //     .values({
        //         clerkId,
        //         email: `${clerkId}@placeholder.com`,
        //         username: `user_${clerkId.slice(-6)}`
        //     })
        //     .onConflictDoNothing({
        //         target: users.clerkId
        //     })
        // await prisma.user.upsert({
        //     where: { clerkId },
        //     update: {},
        //     create: {
        //         clerkId,
        //         email: `${clerkId}@placeholder.com`, // Adjust to your user's email flow
        //         username: `user_${clerkId.slice(-6)}`,
        //     },
        // });

        const saved = db
            .insert(viewedPost)
            .values({
                userClerkId: clerkId,
                postId: postId
            })
            .returning()

        // const saved = await prisma.viewedPost.upsert({
        //     where: {
        //         userClerkId_postId: { userClerkId: clerkId, postId }
        //     },
        //     update: {
        //         createdAt: new Date()
        //     },
        //     create: {
        //         userClerkId: clerkId,
        //         postId: postId
        //     }
        // });

        return { success: true, saved };
    } catch (err) {
        throw new Error((err as Error).message);
    }
}

export async function deleteComment({ clerkId, commentId }: DeleteCommentFields) {
    if (!clerkId || !commentId) {
        throw new Error(`ClerkId Or CommentId is null! ${clerkId} ${commentId}`);
    }
    await db
        .delete(comment)
        .where(
            and(
                eq(comment.userClerkId, clerkId),
                eq(comment.id, commentId)
            )
        )
    // await prisma.comment.delete({
    //     where: { userClerkId: clerkId, id: commentId }
    // });

}