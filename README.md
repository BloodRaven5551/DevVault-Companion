# DevVault Companion

Browser extension (Chrome Manifest V3) that bridges competitive programming websites with **DevVault**.

## Current Features

- Supports **Codeforces** problem pages:
  - `/problemset/problem/<contestId>/<index>`
  - `/contest/<contestId>/problem/<index>`
  - `/group/<groupId>/contest/<contestId>/problem/<index>`
  - `/gym/<contestId>/problem/<index>`
- Supports **AtCoder** task pages:
  - `https://atcoder.jp/contests/<contestId>/tasks/<taskId>`
- Extracts a structured `ExtractedProblem` object:
  - Metadata: `provider`, `providerProblemId`, `contestId`, `problemIndex`, `title`, `url`, `tags`, `rating`
  - Limits: `timeLimit`, `memoryLimit`
  - Content as clean Markdown with preserved MathJax LaTeX (`$...$` / `$$...$$`): `statement`, `input`, `output`, `note`
  - Sample tests: `examples` (`{ input, output }[]`) with exact line breaks (including `.test-example-line` markup)

## Standardized `ExtractedProblem` Contract

```ts
export interface Example {
    input: string;
    output: string;
    explanation?: string;
}

export interface ExtractedProblem {
    provider: string;
    providerProblemId: string;
    contestId?: number;
    problemIndex?: string;
    title: string;
    url: string;
    tags?: string[];
    rating?: number;
    timeLimit?: string;
    memoryLimit?: string;
    statement: string;
    input?: string;
    output?: string;
    examples: Example[];
    constraints?: string;
    note?: string;
}
```

## Build & Load in Chrome

```powershell
npm install
npm run build
```

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `dist/`.
4. Open a supported Codeforces problem page and inspect `[DevVault] Extracted Problem:` in DevTools Console.
