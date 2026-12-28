import {
    DEVVAULT_API_BASE,
    type BackendStatusResponse,
    type ExtensionMessage,
    type ImportProblemResponse
} from "../shared/types";
import type { ExtractedProblem } from "../shared/models/Problem";

async function checkDevVaultStatus(): Promise<BackendStatusResponse> {
    try {
        const response = await fetch(`${DEVVAULT_API_BASE}/`, {
            method: "GET",
            signal: AbortSignal.timeout(2500)
        });

        if (!response.ok) {
            return {
                online: false,
                error: `Backend returned HTTP ${response.status}.`
            };
        }

        const data = (await response.json()) as { version?: string };
        return {
            online: true,
            version: data.version
        };
    } catch {
        return {
            online: false,
            error: "DevVault backend is not running on port 3000."
        };
    }
}

async function importProblemToDevVault(
    problem: ExtractedProblem
): Promise<ImportProblemResponse> {
    try {
        const response = await fetch(
            `${DEVVAULT_API_BASE}/api/problems/import`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(problem),
                signal: AbortSignal.timeout(10000)
            }
        );

        const data = (await response.json()) as {
            message?: string;
            created?: boolean;
            problem?: ImportProblemResponse["problem"];
            error?: string;
        };

        if (!response.ok) {
            return {
                ok: false,
                error: data.error || `Import failed (HTTP ${response.status}).`
            };
        }

        return {
            ok: true,
            created: data.created,
            message: data.message,
            problem: data.problem
        };
    } catch {
        return {
            ok: false,
            error: "Unable to reach DevVault backend at http://127.0.0.1:3000."
        };
    }
}

chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse) => {
        if (message.type === "CHECK_DEVVAULT_STATUS") {
            void checkDevVaultStatus().then(sendResponse);
            return true;
        }

        if (message.type === "IMPORT_PROBLEM") {
            void importProblemToDevVault(message.problem).then(sendResponse);
            return true;
        }

        return false;
    }
);
