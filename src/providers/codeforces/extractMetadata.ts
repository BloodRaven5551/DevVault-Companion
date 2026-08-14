import type { ProblemMetadata } from "../../shared/models/ProblemMetadata";

export function extractMetadata(): ProblemMetadata {
    const path = window.location.pathname;

    const match = path.match(
        /\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/
    );

    if (!match) {
        throw new Error("[DevVault] Unable to determine problem from URL.");
    }

    const titleElement = document.querySelector(".title");

    if (!titleElement) {
        throw new Error("[DevVault] Problem title not found.");
    }

    const title = titleElement.textContent
        ?.replace(/^[A-Za-z0-9]+\.\s*/, "")
        .trim();

    if (!title) {
        throw new Error("[DevVault] Problem title is empty.");
    }

    return {
        contestId: Number(match[1]),
        problemIndex: match[2],
        title
    };
}