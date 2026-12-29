# Changelog

All notable changes to DevVault Companion will be documented here.

## [Unreleased]

### Added
- Added Chrome `alarms` background queue watcher (`devvault-queue-watcher`, every 30s) in `serviceWorker.ts` so queued packs download automatically without manually clicking Start Batch Download.
- Expanded `submitHelper.ts` language auto-selection to support all 16 DevVault languages on Codeforces and AtCoder.
- Added `src/content/submitHelper.ts` to auto-fill Codeforces and AtCoder submit pages (selects C++20/23/17 compiler, populates solution source, highlights Submit button, shows status banner, and triggers delayed verdict sync after submit).
- Added `GET_PENDING_SUBMIT`, `CLEAR_PENDING_SUBMIT`, and `SCHEDULE_VERDICT_SYNC` service worker handlers.
- Added polite single-tab batch download queue worker (`START_QUEUE`, `STOP_QUEUE`, `GET_QUEUE_STATE`) in `serviceWorker.ts` with MathJax settle delay, retry logic, and automatic tab cleanup.
- Added Offline Queue progress card with Start/Stop Batch Download button in the popup UI.
- Added `AtCoderProvider` (`src/providers/atcoder/`) supporting `atcoder.jp/contests/*/tasks/*` including `<var>` math wrapping, constraints, sample tests, and sample explanations.
- Moved `domToMarkdown.ts` to `src/shared/domToMarkdown.ts` so Codeforces and AtCoder share one Markdown + LaTeX engine (added `btn-copy` skip and optional `wrapVarAsMath`).
- Background service worker bridge checking DevVault backend status and sending `POST /api/problems/import` requests to `http://127.0.0.1:3000`.
- Typed extension message contracts in `src/shared/types.ts`.
- On-demand `GET_EXTRACTED_PROBLEM` listener in content script.
- Dark-mode popup UI showing backend online status, detected problem metadata/limits/tags, one-click Import/Re-sync button, feedback messages, and Open in DevVault button.
- Standardized `ProblemMetadata`, `Example`, and `ExtractedProblem` data contract.
- `domToMarkdown` helper preserving MathJax 2/3 LaTeX (`$...$` / `$$...$$`), raw `$$$...$$$` fallback, Markdown formatting, lists, tables, images, and `.test-example-line` sample inputs.
- Structured Codeforces statement extraction (`timeLimit`, `memoryLimit`, `statement`, `input`, `output`, `examples`, `note`).
- Support for `/contest/.../problem/...`, `/group/.../contest/.../problem/...`, and `/gym/.../problem/...` URLs alongside `/problemset/problem/...`.
- Optional `tags` and `rating` extraction from `.tag-box`.

### Changed
- Updated `Provider` interface to expose `name` and `extractProblem(): ExtractedProblem`.
- Updated `CodeforcesProvider` to log structured `ExtractedProblem` objects.

### Fixed
- Updated `AtCoderProvider` statement extractor to support Japanese-only and legacy AtCoder tasks (`問題文`, `制約`, `入力`, `出力`, `入力例 N`, `出力例 N`, full-width digits, `.part` sections, and safe fallback).
- Renamed `src/background/index.ts` to `src/background/serviceWorker.ts` to avoid a `@crxjs/vite-plugin` / Vite 8 filename collision that made `service-worker-loader.js` import the content script instead of the background service worker.
- Added `try/catch` error handling in `popup.ts` `checkStatus()` so the popup never stays stuck on `Checking...`.
