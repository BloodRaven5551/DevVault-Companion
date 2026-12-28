import type { Example } from "../../shared/models/Problem";
import {
    elementToCleanMarkdown,
    extractPreText
} from "../../shared/domToMarkdown";

export interface ExtractedAtCoderStatement {
    timeLimit?: string;
    memoryLimit?: string;
    statement: string;
    constraints?: string;
    input?: string;
    output?: string;
    examples: Example[];
}

function extractLimits(): { timeLimit?: string; memoryLimit?: string } {
    const paragraphs = Array.from(document.querySelectorAll("#main-container p"));
    const limitParagraph = paragraphs.find((p) =>
        /Time Limit:/i.test(p.textContent ?? "")
    );

    if (!limitParagraph) {
        return {};
    }

    const text = (limitParagraph.textContent ?? "").replace(/\s+/g, " ");
    const timeMatch = text.match(/Time Limit:\s*([^/]+?)(?:\s*\/|$)/i);
    const memoryMatch = text.match(/Memory Limit:\s*([^/]+?)$/i);

    return {
        timeLimit: timeMatch?.[1].trim() || undefined,
        memoryLimit: memoryMatch?.[1].trim() || undefined
    };
}

function getSectionContent(section: Element): string {
    const clone = section.cloneNode(true) as Element;
    clone.querySelector("h3")?.remove();
    return elementToCleanMarkdown(clone, { wrapVarAsMath: true });
}

export function extractAtCoderStatement(): ExtractedAtCoderStatement {
    const root =
        document.querySelector("#task-statement .lang-en") ??
        document.querySelector("#task-statement");

    if (!root) {
        throw new Error("[DevVault] AtCoder task statement not found.");
    }

    const { timeLimit, memoryLimit } = extractLimits();

    let statement = "";
    let constraints = "";
    let input = "";
    let output = "";

    const sampleInputs = new Map<number, string>();
    const sampleOutputs = new Map<number, string>();
    const sampleExplanations = new Map<number, string>();

    const sections = Array.from(root.querySelectorAll("section"));

    for (const section of sections) {
        const heading = (section.querySelector("h3")?.textContent ?? "")
            .replace(/\s+/g, " ")
            .trim();

        if (/^Problem Statement$/i.test(heading)) {
            statement = getSectionContent(section);
            continue;
        }

        if (/^Constraints$/i.test(heading)) {
            constraints = getSectionContent(section);
            continue;
        }

        if (/^Input$/i.test(heading)) {
            input = getSectionContent(section);
            continue;
        }

        if (/^Output$/i.test(heading)) {
            output = getSectionContent(section);
            continue;
        }

        const sampleInMatch = heading.match(/^Sample Input\s*(\d+)/i);
        if (sampleInMatch) {
            const idx = Number(sampleInMatch[1]);
            const pre = section.querySelector("pre");
            if (pre) {
                sampleInputs.set(idx, extractPreText(pre));
            }
            continue;
        }

        const sampleOutMatch = heading.match(/^Sample Output\s*(\d+)/i);
        if (sampleOutMatch) {
            const idx = Number(sampleOutMatch[1]);
            const pre = section.querySelector("pre");
            if (pre) {
                sampleOutputs.set(idx, extractPreText(pre));
            }
            const clone = section.cloneNode(true) as Element;
            clone.querySelector("h3")?.remove();
            clone.querySelector("pre")?.remove();
            clone.querySelectorAll(".btn-copy").forEach((el) => el.remove());
            const explanation = elementToCleanMarkdown(clone, {
                wrapVarAsMath: true
            });
            if (explanation) {
                sampleExplanations.set(idx, explanation);
            }
        }
    }

    const indices = Array.from(sampleInputs.keys()).sort((a, b) => a - b);
    const examples: Example[] = [];
    for (const idx of indices) {
        const sampleIn = sampleInputs.get(idx);
        const sampleOut = sampleOutputs.get(idx);
        if (sampleIn !== undefined && sampleOut !== undefined) {
            const explanation = sampleExplanations.get(idx);
            examples.push({
                input: sampleIn,
                output: sampleOut,
                ...(explanation ? { explanation } : {})
            });
        }
    }

    return {
        ...(timeLimit ? { timeLimit } : {}),
        ...(memoryLimit ? { memoryLimit } : {}),
        statement,
        ...(constraints ? { constraints } : {}),
        ...(input ? { input } : {}),
        ...(output ? { output } : {}),
        examples
    };
}
