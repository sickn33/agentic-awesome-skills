import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Skill, StarMap } from '../types';
import { getSkillsIndexCandidateUrls } from '../utils/publicAssetUrls';
import { isCatalogSkillId, isSkillsIndex } from '../utils/skillsIndex';

// The read-only community feed is independent of the authoritative local
// catalog. Download its SDK only once that catalog is ready for use.
async function communityStars(signal: AbortSignal): Promise<StarMap> {
    const { supabase } = await import('../lib/supabase');
    if (signal.aborted || !supabase) return {};
    const { data, error } = await supabase.from('skill_stars').select('skill_id, star_count').abortSignal(signal);
    const stars: StarMap = Object.create(null);
    if (!error && Array.isArray(data)) {
        for (const row of data) {
            if (isCatalogSkillId(row?.skill_id) && Number.isSafeInteger(row.star_count) && row.star_count >= 0) {
                stars[row.skill_id] = row.star_count;
            }
        }
    }
    return stars;
}

interface SkillContextType {
    skills: Skill[];
    stars: StarMap;
    loading: boolean;
    error: string | null;
    refreshSkills: () => Promise<void>;
}

const SkillContext = createContext<SkillContextType | undefined>(undefined);

export function SkillProvider({ children }: { children: React.ReactNode }) {
    const [skills, setSkills] = useState<Skill[]>([]);
    const [stars, setStars] = useState<StarMap>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const request = useRef<AbortController | null>(null);

    const fetchSkillsAndStars = useCallback(async (silent = false) => {
        request.current?.abort();
        request.current = new AbortController();
        const { signal } = request.current;
        if (!silent) setLoading(true);
        setError(null);
        try {
            // Fetch skills index
            const candidateUrls = getSkillsIndexCandidateUrls({
                baseUrl: import.meta.env.BASE_URL,
                origin: window.location.origin,
                pathname: window.location.pathname,
                documentBaseUrl: window.document.baseURI,
            });

            let data: Skill[] | null = null;
            let lastError: Error | null = null;

            for (const url of candidateUrls) {
                try {
                    const res = await fetch(url, { signal });
                    if (signal.aborted) return;
                    if (!res.ok) {
                        throw new Error(`Request failed (${res.status}) for ${url}`);
                    }

                    const rawBody = await res.text();
                    if (signal.aborted) return;
                    let parsed: unknown;

                    try {
                        parsed = JSON.parse(rawBody);
                    } catch {
                        const contentType = res.headers.get('content-type') || 'unknown content type';
                        throw new Error(`Non-JSON response from ${url} (${contentType})`);
                    }

                    if (!isSkillsIndex(parsed)) {
                        throw new Error(`Invalid or empty payload from ${url}`);
                    }

                    data = parsed;
                    break;
                } catch (err) {
                    if (signal.aborted) return;
                    lastError = err instanceof Error ? err : new Error(String(err));
                }
            }

            if (!Array.isArray(data)) {
                throw lastError || new Error('Unable to load skills.json from any known source');
            }

            setSkills(data);

            void communityStars(signal).then(
                (counts) => { if (!signal.aborted) setStars(counts); },
                () => { /* An offline feed must not turn a valid catalog into an error. */ },
            );
        } catch (err) {
            if (signal.aborted) return;
            const message = err instanceof Error ? err.message : 'Unable to load the skills catalog.';
            setError(message);
            console.error('SkillContext: Failed to load skills', err);
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        // StrictMode can dispose the first mount before this microtask runs.
        // A duplicate request can exhaust the local asset rate limit and
        // replace the primary catalog with an older fallback.
        let active = true;
        queueMicrotask(() => {
            if (active) void fetchSkillsAndStars();
        });
        return () => {
            active = false;
            request.current?.abort();
        };
    }, [fetchSkillsAndStars]);

    const refreshSkills = useCallback(async () => {
        await fetchSkillsAndStars(true);
    }, [fetchSkillsAndStars]);

    const value = useMemo(() => ({
        skills,
        stars,
        loading,
        error,
        refreshSkills
    }), [skills, stars, loading, error, refreshSkills]);

    return (
        <SkillContext.Provider value={value}>
            {children}
        </SkillContext.Provider>
    );
}

export function useSkills() {
    const context = useContext(SkillContext);
    if (context === undefined) {
        throw new Error('useSkills must be used within a SkillProvider');
    }
    return context;
}
