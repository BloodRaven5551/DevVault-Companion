import type { ProblemMetadata } from "../../shared/models/ProblemMetadata";

export function extractAtCoderMetadata(): ProblemMetadata {
    const match = window.location.pathname.match(
        /^\/contests\/([^/]+)\/tasks\/([^/]+)/
    );

    if (!match) {
        throw new Error(
            `[DevVault] Unable to determine AtCoder task from URL: ${window.location.pathname}`
        );
    }

    const contestName = match[1];
    const taskId = match[2];

    const titleElement = document.querySelector("#main-container .h2");
    if (!titleElement) {
        throw new Error("[DevVault] AtCoder problem title not found.");
    }

    const clone = titleElement.cloneNode(true) as Element;
    clone.querySelectorAll("a, button").forEach((el) => el.remove());

    const rawTitle = (clone.textContent ?? "").replace(/\s+/g, " ").trim();
    const indexMatch = rawTitle.match(/^([A-Za-z0-9]+)\s*[-–—]\s*(.+)$/);
    const problemIndex = indexMatch ? indexMatch[1] : undefined;
    const title = indexMatch ? indexMatch[2].trim() : rawTitle;

    if (!title) {
        throw new Error("[DevVault] AtCoder problem title is empty.");
    }

    return {
        provider: "atcoder",
        providerProblemId: taskId,
        problemIndex,
        title,
        url: `${window.location.origin}${window.location.pathname}`,
        tags: [contestName]
    };
}
