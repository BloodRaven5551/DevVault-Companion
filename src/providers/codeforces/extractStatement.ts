export function extractStatement(): string {
    const statementElement =
        document.querySelector<HTMLElement>(".problem-statement");

    if (!statementElement) {
        throw new Error("[DevVault] Problem statement not found.");
    }

    return statementElement.innerText
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+$/gm, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}