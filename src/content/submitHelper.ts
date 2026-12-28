import type {
    PendingSubmitPayload,
    PendingSubmitResponse
} from "../shared/types";

function showBanner(text: string): void {
    const existing = document.getElementById("devvault-submit-banner");
    existing?.remove();

    const banner = document.createElement("div");
    banner.id = "devvault-submit-banner";
    banner.style.cssText = [
        "position: fixed",
        "top: 16px",
        "right: 16px",
        "z-index: 999999",
        "background: #171a23",
        "color: #eef1f6",
        "border: 1px solid #22c55e",
        "border-radius: 10px",
        "padding: 12px 14px",
        "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        "font-size: 13px",
        "box-shadow: 0 10px 28px rgba(0,0,0,0.45)",
        "display: flex",
        "align-items: center",
        "gap: 10px",
        "max-width: 360px"
    ].join(";");

    const label = document.createElement("span");
    label.textContent = text;
    label.style.lineHeight = "1.35";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "×";
    closeBtn.style.cssText = [
        "background: transparent",
        "border: none",
        "color: #8f98ac",
        "font-size: 18px",
        "cursor: pointer",
        "padding: 0 2px",
        "line-height: 1"
    ].join(";");
    closeBtn.addEventListener("click", () => banner.remove());

    banner.appendChild(label);
    banner.appendChild(closeBtn);
    document.body.appendChild(banner);
}

function selectPreferredOption(
    select: HTMLSelectElement | null,
    patterns: RegExp[]
): string | null {
    if (!select) return null;
    const options = Array.from(select.options);

    for (const pattern of patterns) {
        const match = options.find((opt) => pattern.test(opt.textContent ?? ""));
        if (match) {
            select.value = match.value;
            select.dispatchEvent(new Event("change", { bubbles: true }));
            return (match.textContent ?? "").trim();
        }
    }

    return null;
}

function setTextareaValue(textarea: HTMLTextAreaElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value"
    )?.set;
    if (setter) {
        setter.call(textarea, value);
    } else {
        textarea.value = value;
    }
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.dispatchEvent(new Event("change", { bubbles: true }));
}

function highlightSubmitButton(button: HTMLElement | null): void {
    if (!button) return;
    button.style.outline = "2px solid #22c55e";
    button.style.outlineOffset = "3px";
    button.addEventListener(
        "click",
        () => {
            void chrome.runtime.sendMessage({ type: "SCHEDULE_VERDICT_SYNC" });
        },
        { once: true }
    );
}

function matchesCurrentPage(handoff: PendingSubmitPayload): boolean {
    const host = window.location.hostname;
    const path = window.location.pathname;

    if (handoff.provider === "codeforces" && host === "codeforces.com") {
        const cfMatch = handoff.providerProblemId.match(/^(\d+)([A-Za-z0-9]+)$/);
        if (!cfMatch) return path.includes("submit");
        const [, contestId, index] = cfMatch;
        return (
            path.includes(`/submit/${contestId}/${index}`) ||
            path.includes(`/contest/${contestId}/submit`)
        );
    }

    if (handoff.provider === "atcoder" && host === "atcoder.jp") {
        return path.includes("/submit");
    }

    return false;
}

const CODEFORCES_LANG_PATTERNS: Record<string, RegExp[]> = {
    cpp: [/GNU G\+\+20/i, /GNU G\+\+23/i, /GNU G\+\+17/i, /G\+\+/i],
    c: [/GNU GCC C11/i, /GCC/i, /\bC\b/i],
    python: [/Python 3/i, /Python/i],
    pypy3: [/PyPy 3/i, /PyPy/i],
    javascript: [/Node\.js/i, /JavaScript/i],
    typescript: [/TypeScript/i, /Node\.js/i],
    java: [/Java 21/i, /Java 17/i, /Java/i],
    kotlin: [/Kotlin 1\.9/i, /Kotlin/i],
    rust: [/Rust/i],
    go: [/\bGo\b/i],
    csharp: [/C#.*10/i, /C#.*8/i, /C#/i],
    ruby: [/Ruby/i],
    php: [/PHP/i],
    perl: [/Perl/i],
    dart: [/Dart/i],
    haskell: [/Haskell/i]
};

const ATCODER_LANG_PATTERNS: Record<string, RegExp[]> = {
    cpp: [/C\+\+\s*20.*gcc/i, /C\+\+\s*23.*gcc/i, /C\+\+\s*\(GCC/i, /C\+\+/i],
    c: [/^C\s*\(gcc/i, /\bC\s*\(/i],
    python: [/Python.*CPython/i, /Python 3/i, /Python/i],
    pypy3: [/PyPy/i],
    javascript: [/JavaScript.*Node/i, /Node\.js/i],
    typescript: [/TypeScript/i],
    java: [/Java.*OpenJDK/i, /Java/i],
    kotlin: [/Kotlin/i],
    rust: [/Rust/i],
    go: [/\bGo\b/i],
    csharp: [/C#/i],
    ruby: [/Ruby/i],
    php: [/PHP/i],
    perl: [/Perl/i],
    dart: [/Dart/i],
    haskell: [/Haskell/i]
};

function fillCodeforcesSubmit(handoff: PendingSubmitPayload): void {
    const langSelect = document.querySelector<HTMLSelectElement>(
        'select[name="programTypeId"]'
    );
    const patterns =
        CODEFORCES_LANG_PATTERNS[handoff.language.toLowerCase()] ??
        CODEFORCES_LANG_PATTERNS.cpp;
    const chosenLang = selectPreferredOption(langSelect, patterns);

    const toggleCheckbox = document.querySelector<HTMLInputElement>(
        "#toggleEditorCheckbox"
    );
    // Switch from Ace editor to plain textarea so value submission is guaranteed
    if (toggleCheckbox && toggleCheckbox.checked) {
        toggleCheckbox.click();
    }

    const sourceTextarea = document.querySelector<HTMLTextAreaElement>(
        'textarea[name="source"], #sourceCodeTextarea'
    );
    if (!sourceTextarea) {
        showBanner(
            `DevVault: Code ready for ${handoff.providerProblemId} — please log in and paste (already copied).`
        );
        return;
    }

    setTextareaValue(sourceTextarea, handoff.code);
    const submitBtn = document.querySelector<HTMLElement>(
        'input.submit, button[type="submit"], form.submit-form input[type="submit"]'
    );
    highlightSubmitButton(submitBtn);

    showBanner(
        `DevVault: Filled ${handoff.providerProblemId}${chosenLang ? ` (${chosenLang})` : ""} — review & click Submit!`
    );
}

function fillAtCoderSubmit(handoff: PendingSubmitPayload): void {
    const taskSelect = document.querySelector<HTMLSelectElement>(
        'select[name="data.TaskScreenName"]'
    );
    if (taskSelect) {
        const match = Array.from(taskSelect.options).find(
            (opt) => opt.value === handoff.providerProblemId
        );
        if (match) {
            taskSelect.value = match.value;
            taskSelect.dispatchEvent(new Event("change", { bubbles: true }));
        }
    }

    const langSelect = document.querySelector<HTMLSelectElement>(
        'select[name="data.LanguageId"]'
    );
    const patterns =
        ATCODER_LANG_PATTERNS[handoff.language.toLowerCase()] ??
        ATCODER_LANG_PATTERNS.cpp;
    const chosenLang = selectPreferredOption(langSelect, patterns);

    const plainTextarea = document.querySelector<HTMLTextAreaElement>(
        'textarea[name="sourceCode"]'
    );
    const toggleBtn = document.querySelector<HTMLElement>(".btn-toggle-editor");
    // Ensure plain textarea is visible rather than hidden behind Ace
    if (
        plainTextarea &&
        toggleBtn &&
        window.getComputedStyle(plainTextarea).display === "none"
    ) {
        toggleBtn.click();
    }

    const targetTextarea = document.querySelector<HTMLTextAreaElement>(
        'textarea[name="sourceCode"]'
    );
    if (!targetTextarea) {
        showBanner(
            `DevVault: Code ready for ${handoff.providerProblemId} — please log in and paste (already copied).`
        );
        return;
    }

    setTextareaValue(targetTextarea, handoff.code);
    const submitBtn = document.querySelector<HTMLElement>("#submit");
    highlightSubmitButton(submitBtn);

    showBanner(
        `DevVault: Filled ${handoff.providerProblemId}${chosenLang ? ` (${chosenLang})` : ""} — review & click Submit!`
    );
}

async function initSubmitHelper(): Promise<void> {
    try {
        const response = (await chrome.runtime.sendMessage({
            type: "GET_PENDING_SUBMIT"
        })) as PendingSubmitResponse | undefined;

        const handoff = response?.handoff;
        if (!handoff || !matchesCurrentPage(handoff)) {
            return;
        }

        // Consume immediately so refreshing won't re-fill stale code
        await chrome.runtime.sendMessage({ type: "CLEAR_PENDING_SUBMIT" });

        // Give page scripts a short moment to initialize editors
        setTimeout(() => {
            if (handoff.provider === "codeforces") {
                fillCodeforcesSubmit(handoff);
            } else if (handoff.provider === "atcoder") {
                fillAtCoderSubmit(handoff);
            }
        }, 500);
    } catch {
        // Silently ignore if DevVault backend is offline
    }
}

void initSubmitHelper();
