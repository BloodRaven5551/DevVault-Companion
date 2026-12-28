import type { ProblemMetadata } from "../../shared/models/ProblemMetadata";

interface ParsedProblemUrl {
    contestId: number;
    problemIndex: string;
    isGym: boolean;
}

function parseProblemUrl(pathname: string): ParsedProblemUrl {
    const patterns: Array<{ regex: RegExp; isGym: boolean }> = [
        { regex: /^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/, isGym: false },
        { regex: /^\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)/, isGym: false },
        { regex: /^\/group\/[^/]+\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)/, isGym: false },
        { regex: /^\/gym\/(\d+)\/problem\/([A-Za-z0-9]+)/, isGym: true }
    ];

    for (const { regex, isGym } of patterns) {
        const match = pathname.match(regex);
        if (match) {
            return {
                contestId: Number(match[1]),
                problemIndex: match[2],
                isGym
            };
        }
    }

    throw new Error(`[DevVault] Unable to determine problem from URL: ${pathname}`);
}

function extractTagsAndRating(): { tags?: string[]; rating?: number } {
    const tagElements = Array.from(document.querySelectorAll(".tag-box"));
    if (tagElements.length === 0) {
        return {};
    }

    const tags: string[] = [];
    let rating: number | undefined;

    for (const el of tagElements) {
        const text = (el.textContent ?? "").trim();
        if (!text) {
            continue;
        }

        const ratingMatch = text.match(/^\*(\d+)$/);
        if (ratingMatch) {
            rating = Number(ratingMatch[1]);
        } else {
            tags.push(text);
        }
    }

    return {
        tags: tags.length > 0 ? tags : undefined,
        rating
    };
}

export function extractMetadata(): ProblemMetadata {
    const { contestId, problemIndex, isGym } = parseProblemUrl(
        window.location.pathname
    );

    const titleElement =
        document.querySelector(".problem-statement .header .title") ??
        document.querySelector(".title");

    if (!titleElement) {
        throw new Error("[DevVault] Problem title not found.");
    }

    const title = (titleElement.textContent ?? "")
        .replace(/^[A-Za-z0-9]+\.\s*/, "")
        .trim();

    if (!title) {
        throw new Error("[DevVault] Problem title is empty.");
    }

    const providerProblemId = isGym
        ? `gym-${contestId}${problemIndex}`
        : `${contestId}${problemIndex}`;

    const { tags, rating } = extractTagsAndRating();

    return {
        provider: "codeforces",
        providerProblemId,
        contestId,
        problemIndex,
        title,
        url: `${window.location.origin}${window.location.pathname}`,
        ...(tags ? { tags } : {}),
        ...(rating !== undefined ? { rating } : {})
    };
}
