# Changelog

All notable changes to DevVault Companion will be documented here.

## [Unreleased]

### Added
- Standardized `ProblemMetadata`, `Example`, and `ExtractedProblem` data contract.
- `domToMarkdown` helper preserving MathJax 2/3 LaTeX (`$...$` / `$$...$$`), raw `$$$...$$$` fallback, Markdown formatting, lists, tables, images, and `.test-example-line` sample inputs.
- Structured Codeforces statement extraction (`timeLimit`, `memoryLimit`, `statement`, `input`, `output`, `examples`, `note`).
- Support for `/contest/.../problem/...`, `/group/.../contest/.../problem/...`, and `/gym/.../problem/...` URLs alongside `/problemset/problem/...`.
- Optional `tags` and `rating` extraction from `.tag-box`.

### Changed
- Updated `Provider` interface to expose `name` and `extractProblem(): ExtractedProblem`.
- Updated `CodeforcesProvider` to log structured `ExtractedProblem` objects.
