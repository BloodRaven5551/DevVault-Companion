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

function normalizeFullWidthDigits(text: string): string {
    return text.replace(/[０-９]/g, (ch) =>
        String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
    );
}

function extractLimits(): { timeLimit?: string; memoryLimit?: string } {
    const paragraphs = Array.from(document.querySelectorAll("#main-container p"));
    const limitParagraph = paragraphs.find((p) =>
        /Time Limit:|実行時間制限:/i.test(p.textContent ?? "")
    );

    if (!limitParagraph) {
        return {};
    }

    const text = (limitParagraph.textContent ?? "").replace(/\s+/g, " ");
    const timeMatch = text.match(
        /(?:Time Limit|実行時間制限):\s*([^/]+?)(?:\s*\/|$)/i
    );
    const memoryMatch = text.match(
        /(?:Memory Limit|メモリ制限):\s*([^/]+?)$/i
    );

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

function pickStatementRoot(): Element {
    const en = document.querySelector("#task-statement .lang-en");
    if (en && (en.textContent ?? "").trim().length > 0) {
        return en;
    }

    const ja = document.querySelector("#task-statement .lang-ja");
    if (ja && (ja.textContent ?? "").trim().length > 0) {
        return ja;
    }

    const root = document.querySelector("#task-statement");
    if (root) {
        return root;
    }

    throw new Error("[DevVault] AtCoder task statement not found.");
}

export function extractAtCoderStatement(): ExtractedAtCoderStatement {
    const root = pickStatementRoot();
    const { timeLimit, memoryLimit } = extractLimits();

    let statement = "";
    let constraints = "";
    let input = "";
    let output = "";

    const sampleInputs = new Map<number, string>();
    const sampleOutputs = new Map<number, string>();
    const sampleExplanations = new Map<number, string>();

    let sections = Array.from(root.querySelectorAll("section"));
    if (sections.length === 0) {
        sections = Array.from(root.querySelectorAll(".part"));
    }

    const statementParts: string[] = [];

    for (const section of sections) {
        const rawHeading = (section.querySelector("h3")?.textContent ?? "")
            .replace(/\s+/g, " ")
            .trim();
        const heading = normalizeFullWidthDigits(rawHeading);

        if (/^(Problem Statement|問題文)$/i.test(heading)) {
            statementParts.push(getSectionContent(section));
            continue;
        }

        if (/^(Constraints|制約)$/i.test(heading)) {
            constraints = getSectionContent(section);
            continue;
        }

        if (/^(Input|入力|Input Format)$/i.test(heading)) {
            input = getSectionContent(section);
            continue;
        }

        if (/^(Output|出力|Output Format)$/i.test(heading)) {
            output = getSectionContent(section);
            continue;
        }

        const sampleInMatch = heading.match(/^(?:Sample Input|入力例)\s*(\d+)/i);
        if (sampleInMatch) {
            const idx = Number(sampleInMatch[1]);
            const pre = section.querySelector("pre");
            if (pre) {
                sampleInputs.set(idx, extractPreText(pre));
            }
            continue;
        }

        const sampleOutMatch = heading.match(/^(?:Sample Output|出力例)\s*(\d+)/i);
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
            continue;
        }

        // Preserve extra legacy sections (e.g. Subtasks / Notes / 部分点)
        if (/^(Notes?|部分点|解説|Score|配点)$/i.test(heading)) {
            const extra = getSectionContent(section);
            if (extra) {
                statementParts.push(`### ${rawHeading}\n\n${extra}`);
            }
        }
    }

    statement = statementParts.filter(Boolean).join("\n\n");

    // Final fallback if a legacy AtCoder page used non-standard section headers
    if (!statement) {
        statement = elementToCleanMarkdown(root, { wrapVarAsMath: true });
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
