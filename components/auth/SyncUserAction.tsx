"use client";

import React, { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation } from "@tanstack/react-query";
import { ensureUserInDb } from "@/actions/userActions";

const SyncUserAction = () => {
    const { user, isLoaded, isSignedIn } = useUser();
    const hasSynced = useRef(false);

    const { mutateAsync } = useMutation({
        mutationFn: ensureUserInDb,
    });

    useEffect(() => {
        if (!isLoaded || !isSignedIn || !user || hasSynced.current) {
            return;
        }

        let cancelled = false;
        hasSynced.current = true;

        const syncUser = async () => {
            try {
                await mutateAsync({
                    clerkId: user.id ?? "",
                });
            } catch (err) {
                if (!cancelled) {
                    hasSynced.current = false;
                    console.error("Failed to sync user:", err);
                }
            }
        };

        void syncUser();

        return () => {
            cancelled = true;
        };
    }, [isLoaded, isSignedIn, user, mutateAsync]);

    return null;
};

export default SyncUserAction;