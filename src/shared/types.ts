import type { ExtractedProblem } from "./models/Problem";

export const DEVVAULT_API_BASE = "http://127.0.0.1:3000";
export const DEVVAULT_APP_BASE = "http://localhost:5173";

export type ExtensionMessage =
    | { type: "GET_EXTRACTED_PROBLEM" }
    | { type: "CHECK_DEVVAULT_STATUS" }
    | { type: "IMPORT_PROBLEM"; problem: ExtractedProblem };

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
