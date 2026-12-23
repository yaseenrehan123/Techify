import { PostFilters } from "../types";

// src/lib/posts/cache.ts
export function buildPostsCacheKey({
    filters,
    trimmedQuery,
    limit,
    page,
}: {
    filters?: PostFilters;
    trimmedQuery: string;
    limit: number;
    page: number;
}) {
    const filterKey = [
        `feed=${filters?.feed}`,
        `clerk=${filters?.clerkId ?? ""}`,
        `post=${filters?.postId ?? ""}`,
        `q=${encodeURIComponent(trimmedQuery)}`,
    ].join(":");

    return `fetchPosts:${filterKey}:limit=${limit}:page=${page}`;
}