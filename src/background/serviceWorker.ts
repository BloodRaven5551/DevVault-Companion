import {
    DEVVAULT_API_BASE,
    type BackendStatusResponse,
    type ExtensionMessage,
    type ExtractProblemResponse,
    type ImportProblemResponse,
    type QueueStateResponse,
    type QueueSummary
} from "../shared/types";
import type { ExtractedProblem } from "../shared/models/Problem";

interface QueueItem {
    id: number;
    problemId: string;
    provider: string;
    providerProblemId: string;
    title: string;
    url: string;
}

let queueRunning = false;
let stopRequested = false;
let currentTitle: string | undefined;
let lastError: string | undefined;
const QUEUE_ALARM_NAME = "devvault-queue-watcher";

function ensureQueueWatcher(): void {
    chrome.alarms.create(QUEUE_ALARM_NAME, { periodInMinutes: 0.5 });
}

async function autoCheckAndRunQueue(): Promise<void> {
    if (queueRunning || stopRequested) return;
    const state = await fetchQueueSummary();
    if (
        state.ok &&
        state.summary &&
        state.summary.pending + state.summary.downloading > 0
    ) {
        void runQueueLoop();
    }
}

chrome.runtime.onInstalled.addListener(() => {
    ensureQueueWatcher();
});

chrome.runtime.onStartup.addListener(() => {
    ensureQueueWatcher();
    void autoCheckAndRunQueue();
});

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === QUEUE_ALARM_NAME) {
        stopRequested = false;
        void autoCheckAndRunQueue();
    }
});

ensureQueueWatcher();

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkDevVaultStatus(): Promise<BackendStatusResponse> {
    try {
        const response = await fetch(`${DEVVAULT_API_BASE}/api/health`, {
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

async function fetchQueueSummary(): Promise<QueueStateResponse> {
    try {
        const response = await fetch(`${DEVVAULT_API_BASE}/api/queue`, {
            method: "GET",
            signal: AbortSignal.timeout(3000)
        });
        if (!response.ok) {
            return { ok: false, running: queueRunning };
        }
        const data = (await response.json()) as { summary: QueueSummary };
        return {
            ok: true,
            running: queueRunning,
            currentTitle,
            lastError,
            summary: data.summary
        };
    } catch {
        return { ok: false, running: queueRunning, currentTitle, lastError };
    }
}

function waitForTabComplete(tabId: number, timeoutMs = 25000): Promise<void> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            chrome.tabs.onUpdated.removeListener(onUpdated);
            reject(new Error("Timed out waiting for problem page to load."));
        }, timeoutMs);

        const onUpdated = (
            updatedTabId: number,
            changeInfo: { status?: string }
        ) => {
            if (updatedTabId === tabId && changeInfo.status === "complete") {
                clearTimeout(timer);
                chrome.tabs.onUpdated.removeListener(onUpdated);
                resolve();
            }
        };

        chrome.tabs.onUpdated.addListener(onUpdated);
    });
}

async function extractFromTabWithRetry(
    tabId: number
): Promise<ExtractProblemResponse> {
    let lastMessage = "Content script did not respond.";
    for (let attempt = 0; attempt < 4; attempt++) {
        try {
            const response = (await chrome.tabs.sendMessage(tabId, {
                type: "GET_EXTRACTED_PROBLEM"
            })) as ExtractProblemResponse | undefined;
            if (response?.ok && response.problem) {
                return response;
            }
            if (response?.error) {
                lastMessage = response.error;
            }
        } catch (err) {
            lastMessage =
                err instanceof Error ? err.message : "Failed to reach tab.";
        }
        await delay(1000);
    }
    return { ok: false, error: lastMessage };
}

async function markQueueItem(
    id: number,
    status: "done" | "failed",
    error?: string
): Promise<void> {
    await fetch(`${DEVVAULT_API_BASE}/api/queue/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, error })
    }).catch(() => {});
}

async function runQueueLoop(): Promise<void> {
    if (queueRunning) return;
    queueRunning = true;
    stopRequested = false;
    lastError = undefined;

    try {
        await fetch(`${DEVVAULT_API_BASE}/api/queue/reset-stuck`, {
            method: "POST"
        }).catch(() => {});

        while (!stopRequested) {
            const nextRes = await fetch(`${DEVVAULT_API_BASE}/api/queue/next`, {
                method: "POST",
                signal: AbortSignal.timeout(5000)
            });
            if (!nextRes.ok) {
                lastError = `Queue API returned HTTP ${nextRes.status}.`;
                break;
            }

            const { item } = (await nextRes.json()) as {
                item: QueueItem | null;
            };
            if (!item) {
                break;
            }

            currentTitle = `${item.providerProblemId} — ${item.title}`;
            let tabId: number | undefined;

            try {
                const tab = await chrome.tabs.create({
                    url: item.url,
                    active: false
                });
                tabId = tab.id;
                if (tabId === undefined) {
                    throw new Error("Could not open background tab.");
                }

                await waitForTabComplete(tabId);
                // Give MathJax a moment to settle before extracting
                await delay(2200);

                const extracted = await extractFromTabWithRetry(tabId);
                if (!extracted.ok || !extracted.problem) {
                    throw new Error(
                        extracted.error || "Failed to extract problem statement."
                    );
                }

                const imported = await importProblemToDevVault(extracted.problem);
                if (!imported.ok) {
                    throw new Error(
                        imported.error || "Failed to import into DevVault."
                    );
                }

                await markQueueItem(item.id, "done");
            } catch (error) {
                const msg =
                    error instanceof Error ? error.message : "Download failed.";
                lastError = `${item.providerProblemId}: ${msg}`;
                await markQueueItem(item.id, "failed", msg);
            } finally {
                if (tabId !== undefined) {
                    await chrome.tabs.remove(tabId).catch(() => {});
                }
            }

            if (!stopRequested) {
                // Polite delay between problem pages
                await delay(2500);
            }
        }
    } catch (error) {
        lastError =
            error instanceof Error ? error.message : "Queue worker stopped.";
    } finally {
        queueRunning = false;
        currentTitle = undefined;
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

        if (message.type === "GET_QUEUE_STATE") {
            void fetchQueueSummary().then((state) => {
                if (
                    !queueRunning &&
                    !stopRequested &&
                    state.ok &&
                    state.summary &&
                    state.summary.pending > 0
                ) {
                    void runQueueLoop();
                }
                sendResponse(state);
            });
            return true;
        }

        if (message.type === "START_QUEUE") {
            void runQueueLoop();
            sendResponse({ ok: true, running: true });
            return false;
        }

        if (message.type === "STOP_QUEUE") {
            stopRequested = true;
            sendResponse({ ok: true, running: queueRunning });
            return false;
        }

        if (message.type === "GET_PENDING_SUBMIT") {
            void fetch(`${DEVVAULT_API_BASE}/api/sync/submit-queue`, {
                method: "GET",
                signal: AbortSignal.timeout(3000)
            })
                .then(async (res) => {
                    if (!res.ok) return { ok: false, handoff: null };
                    const data = (await res.json()) as { handoff: unknown };
                    return { ok: true, handoff: data.handoff };
                })
                .catch(() => ({ ok: false, handoff: null }))
                .then(sendResponse);
            return true;
        }

        if (message.type === "CLEAR_PENDING_SUBMIT") {
            void fetch(`${DEVVAULT_API_BASE}/api/sync/submit-queue`, {
                method: "DELETE",
                signal: AbortSignal.timeout(3000)
            })
                .then(() => sendResponse({ ok: true }))
                .catch(() => sendResponse({ ok: false }));
            return true;
        }

        if (message.type === "SCHEDULE_VERDICT_SYNC") {
            setTimeout(() => {
                void fetch(`${DEVVAULT_API_BASE}/api/sync/all`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({})
                }).catch(() => {});
            }, 12000);
            sendResponse({ ok: true });
            return false;
        }

        return false;
    }
);
