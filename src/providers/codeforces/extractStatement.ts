import type { Example } from "../../shared/models/Problem";
import {
    elementToCleanMarkdown,
    extractPreText
} from "../../shared/domToMarkdown";

export interface ExtractedStatement {
    timeLimit?: string;
    memoryLimit?: string;
    statement: string;
    input?: string;
    output?: string;
    examples: Example[];
    note?: string;
}

function extractHeaderLimit(
    headerElement: Element | null,
    selector: string,
    fallbackLabelPattern: RegExp
): string | undefined {
    const target = headerElement?.querySelector(selector);
    if (!target) {
        return undefined;
    }

    const clone = target.cloneNode(true) as Element;
    clone.querySelectorAll(".property-title").forEach((el) => el.remove());

    const value = (clone.textContent ?? "")
        .replace(fallbackLabelPattern, "")
        .replace(/\s+/g, " ")
        .trim();

    return value || undefined;
}

function extractDescription(statementRoot: Element): string {
    const excludedClasses = [
        "header",
        "input-specification",
        "output-specification",
        "sample-tests",
        "note"
    ];

    const descriptionBlocks = Array.from(statementRoot.children).filter((child) => {
        if (child.tagName.toLowerCase() !== "div") {
            return false;
        }
        return !excludedClasses.some((cls) => child.classList.contains(cls));
    });

    return descriptionBlocks
        .map((block) => elementToCleanMarkdown(block))
        .filter(Boolean)
        .join("\n\n");
}

function extractExamples(statementRoot: Element): Example[] {
    const examples: Example[] = [];
    const sampleContainers = Array.from(
        statementRoot.querySelectorAll(".sample-tests .sample-test")
    );

    for (const container of sampleContainers) {
        const inputs = Array.from(container.querySelectorAll(":scope > .input pre"));
        const outputs = Array.from(container.querySelectorAll(":scope > .output pre"));

        const pairCount = Math.min(inputs.length, outputs.length);
        for (let i = 0; i < pairCount; i++) {
            examples.push({
                input: extractPreText(inputs[i]),
                output: extractPreText(outputs[i])
            });
        }
    }

    return examples;
}

export function extractStatement(): ExtractedStatement {
    const statementElement = document.querySelector(".problem-statement");

    if (!statementElement) {
        throw new Error("[DevVault] Problem statement not found.");
    }

    const header = statementElement.querySelector(":scope > .header");
    const timeLimit = extractHeaderLimit(
        header,
        ".time-limit",
        /^time limit per test/i
    );
    const memoryLimit = extractHeaderLimit(
        header,
        ".memory-limit",
        /^memory limit per test/i
    );

    const statement = extractDescription(statementElement);
    const input = elementToCleanMarkdown(
        statementElement.querySelector(":scope > .input-specification")
    );
    const output = elementToCleanMarkdown(
        statementElement.querySelector(":scope > .output-specification")
    );
    const examples = extractExamples(statementElement);
    const note = elementToCleanMarkdown(
        statementElement.querySelector(":scope > .note")
    );

    return {
        ...(timeLimit ? { timeLimit } : {}),
        ...(memoryLimit ? { memoryLimit } : {}),
        statement,
        ...(input ? { input } : {}),
        ...(output ? { output } : {}),
        examples,
        ...(note ? { note } : {})
    };
}
