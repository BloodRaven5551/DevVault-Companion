import type { ExtractedProblem } from "./models/Problem";

export const DEVVAULT_API_BASE = "http://127.0.0.1:3000";
export const DEVVAULT_APP_BASE = "http://127.0.0.1:3000";

export type ExtensionMessage =
    | { type: "GET_EXTRACTED_PROBLEM" }
    | { type: "CHECK_DEVVAULT_STATUS" }
    | { type: "IMPORT_PROBLEM"; problem: ExtractedProblem }
    | { type: "GET_QUEUE_STATE" }
    | { type: "START_QUEUE" }
    | { type: "STOP_QUEUE" }
    | { type: "GET_PENDING_SUBMIT" }
    | { type: "CLEAR_PENDING_SUBMIT" }
    | { type: "SCHEDULE_VERDICT_SYNC" };

export interface PendingSubmitPayload {
    problemId: string;
    provider: string;
    providerProblemId: string;
    submitUrl: string;
    language: string;
    code: string;
    createdAt: string;
}

export interface PendingSubmitResponse {
    ok: boolean;
    handoff?: PendingSubmitPayload | null;
}

export interface ExtractProblemResponse {
    ok: boolean;
    problem?: ExtractedProblem;
    error?: string;
}

export interface BackendStatusResponse {
    online: boolean;
    version?: string;
    error?: string;
}

export interface ImportedProblemRecord {
    id: string;
    provider: string;
    providerProblemId: string;
    title: string;
    difficulty: string;
}

export interface ImportProblemResponse {
    ok: boolean;
    created?: boolean;
    message?: string;
    problem?: ImportedProblemRecord;
    error?: string;
}

export interface QueueSummary {
    pending: number;
    downloading: number;
    done: number;
    failed: number;
    total: number;
}

export interface QueueStateResponse {
    ok: boolean;
    running: boolean;
    currentTitle?: string;
    lastError?: string;
    summary?: QueueSummary;
}
