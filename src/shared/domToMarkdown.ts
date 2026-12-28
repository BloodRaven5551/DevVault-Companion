const SKIP_CLASSES = [
    "MathJax",
    "MathJax_Preview",
    "MathJax_Display",
    "MathJax_SVG",
    "MathJax_SVG_Display",
    "input-output-copier",
    "btn-copy",
    "section-title"
];

export interface MarkdownOptions {
    wrapVarAsMath?: boolean;
}

function shouldSkipElement(element: Element): boolean {
    const tag = element.tagName.toLowerCase();

    if (tag === "style" || tag === "noscript" || tag === "mjx-assistive-mml") {
        return true;
    }

    if (tag === "script") {
        const type = element.getAttribute("type") ?? "";
        return !type.startsWith("math/tex");
    }

    return SKIP_CLASSES.some((className) =>
        element.classList.contains(className)
    );
}

function normalizeRawTexDelimiters(text: string): string {
    return text
        .replace(/\${6}([\s\S]*?)\${6}/g, (_match, expr: string) => `$$${expr.trim()}$$`)
        .replace(/\${3}([\s\S]*?)\${3}/g, (_match, expr: string) => `$${expr.trim()}$`);
}

function resolveUrl(rawUrl: string | null): string {
    if (!rawUrl) {
        return "";
    }

    try {
        return new URL(rawUrl, window.location.origin).href;
    } catch {
        return rawUrl;
    }
}

function renderList(
    listElement: Element,
    ordered: boolean,
    options: MarkdownOptions
): string {
    const items = Array.from(listElement.children).filter(
        (child) => child.tagName.toLowerCase() === "li"
    );

    return items
        .map((item, index) => {
            const prefix = ordered ? `${index + 1}. ` : "- ";
            const body = nodesToMarkdown(Array.from(item.childNodes), options)
                .replace(/\n{3,}/g, "\n\n")
                .trim()
                .replace(/\n/g, "\n   ");
            return `${prefix}${body}`;
        })
        .join("\n");
}

function renderTable(tableElement: Element, options: MarkdownOptions): string {
    const rows = Array.from(tableElement.querySelectorAll("tr")).map((row) =>
        Array.from(row.children).map((cell) =>
            nodesToMarkdown(Array.from(cell.childNodes), options)
                .replace(/\s+/g, " ")
                .trim()
        )
    );

    if (rows.length === 0) {
        return "";
    }

    const lines = rows.map((cells) => `| ${cells.join(" | ")} |`);

    if (rows.length > 1) {
        const separator = `| ${rows[0].map(() => "---").join(" | ")} |`;
        lines.splice(1, 0, separator);
    }

    return lines.join("\n");
}

function elementToMarkdown(element: Element, options: MarkdownOptions): string {
    if (shouldSkipElement(element)) {
        return "";
    }

    const tag = element.tagName.toLowerCase();

    if (tag === "script") {
        const type = element.getAttribute("type") ?? "";
        const tex = (element.textContent ?? "").trim();
        if (!tex) {
            return "";
        }
        if (type.includes("mode=display")) {
            return `\n\n$$\n${tex}\n$$\n\n`;
        }
        return `$${tex}$`;
    }

    if (tag === "mjx-container") {
        const annotation = element.querySelector(
            'annotation[encoding="application/x-tex"]'
        );
        const tex = annotation?.textContent?.trim();
        if (tex) {
            const isDisplay = element.getAttribute("display") === "true";
            return isDisplay ? `\n\n$$\n${tex}\n$$\n\n` : `$${tex}$`;
        }
        return element.textContent ?? "";
    }

    if (tag === "var" && options.wrapVarAsMath) {
        if (element.querySelector('script[type^="math/tex"], mjx-container')) {
            return nodesToMarkdown(Array.from(element.childNodes), options);
        }
        const tex = (element.textContent ?? "").trim();
        if (!tex) {
            return "";
        }
        return tex.includes("$") ? tex : `$${tex}$`;
    }

    if (tag === "br") {
        return "\n";
    }

    if (tag === "img") {
        const alt = element.getAttribute("alt") ?? "image";
        const src = resolveUrl(element.getAttribute("src"));
        return src ? `![${alt}](${src})` : "";
    }

    if (tag === "pre") {
        const text = extractPreText(element);
        return `\n\n\`\`\`\n${text}\n\`\`\`\n\n`;
    }

    if (tag === "ul") {
        return `\n\n${renderList(element, false, options)}\n\n`;
    }

    if (tag === "ol") {
        return `\n\n${renderList(element, true, options)}\n\n`;
    }

    if (tag === "table") {
        return `\n\n${renderTable(element, options)}\n\n`;
    }

    const inner = nodesToMarkdown(Array.from(element.childNodes), options);

    if (tag === "p" || tag === "div" || tag === "center") {
        const trimmed = inner.trim();
        return trimmed ? `\n\n${trimmed}\n\n` : "";
    }

    if (tag === "blockquote") {
        const trimmed = inner.trim();
        if (!trimmed) {
            return "";
        }
        const quoted = trimmed
            .split("\n")
            .map((line) => `> ${line}`)
            .join("\n");
        return `\n\n${quoted}\n\n`;
    }

    if (tag === "b" || tag === "strong") {
        const trimmed = inner.trim();
        return trimmed ? `**${trimmed}**` : "";
    }

    if (tag === "i" || tag === "em") {
        const trimmed = inner.trim();
        return trimmed ? `*${trimmed}*` : "";
    }

    if (tag === "code") {
        const trimmed = inner.trim();
        return trimmed ? `\`${trimmed}\`` : "";
    }

    if (tag === "sup") {
        const trimmed = inner.trim();
        if (!trimmed) {
            return "";
        }
        return trimmed.length === 1 ? `^${trimmed}` : `^{${trimmed}}`;
    }

    if (tag === "sub") {
        const trimmed = inner.trim();
        if (!trimmed) {
            return "";
        }
        return trimmed.length === 1 ? `_${trimmed}` : `_{${trimmed}}`;
    }

    if (tag === "a") {
        const href = resolveUrl(element.getAttribute("href"));
        const label = inner.trim() || href;
        return href ? `[${label}](${href})` : label;
    }

    if (tag === "span") {
        const trimmed = inner.trim();
        if (!trimmed) {
            return "";
        }
        if (element.classList.contains("tex-font-style-tt")) {
            return `\`${trimmed}\``;
        }
        if (element.classList.contains("tex-font-style-bf")) {
            return `**${trimmed}**`;
        }
        if (element.classList.contains("tex-font-style-it")) {
            return `*${trimmed}*`;
        }
        if (element.classList.contains("tex-font-style-striked")) {
            return `~~${trimmed}~~`;
        }
        return inner;
    }

    if (/^h[1-6]$/.test(tag)) {
        const level = Number(tag[1]);
        const trimmed = inner.trim();
        return trimmed ? `\n\n${"#".repeat(level)} ${trimmed}\n\n` : "";
    }

    return inner;
}

function nodesToMarkdown(
    nodes: ChildNode[],
    options: MarkdownOptions
): string {
    return nodes
        .map((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const raw = node.textContent ?? "";
                const collapsed = raw.replace(/\s+/g, " ");
                return normalizeRawTexDelimiters(collapsed);
            }
            if (node.nodeType === Node.ELEMENT_NODE) {
                return elementToMarkdown(node as Element, options);
            }
            return "";
        })
        .join("");
}

export function elementToCleanMarkdown(
    element: Element | null,
    options: MarkdownOptions = {}
): string {
    if (!element) {
        return "";
    }

    return nodesToMarkdown(Array.from(element.childNodes), options)
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n[ \t]+/g, "\n")
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

export function extractPreText(preElement: Element): string {
    const exampleLines = preElement.querySelectorAll(".test-example-line");
    if (exampleLines.length > 0) {
        return Array.from(exampleLines)
            .map((line) => (line.textContent ?? "").replace(/\r/g, ""))
            .join("\n")
            .trimEnd();
    }

    const parts: string[] = [];
    const walk = (node: ChildNode) => {
        if (node.nodeType === Node.TEXT_NODE) {
            parts.push(node.textContent ?? "");
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) {
            return;
        }
        const el = node as Element;
        const tag = el.tagName.toLowerCase();
        if (tag === "br") {
            parts.push("\n");
            return;
        }
        if (tag === "div" && parts.length > 0 && !parts[parts.length - 1].endsWith("\n")) {
            parts.push("\n");
        }
        el.childNodes.forEach(walk);
        if (tag === "div" && !parts[parts.length - 1]?.endsWith("\n")) {
            parts.push("\n");
        }
    };

    preElement.childNodes.forEach(walk);

    return parts
        .join("")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/^\n+/, "")
        .replace(/\n+$/, "");
}
