import {
    DEVVAULT_APP_BASE,
    type BackendStatusResponse,
    type ExtractProblemResponse,
    type ImportProblemResponse,
    type QueueStateResponse
} from "../shared/types";
import type { ExtractedProblem } from "../shared/models/Problem";

const statusBadge = document.getElementById("status-badge") as HTMLSpanElement;
const statusText = document.getElementById("status-text") as HTMLSpanElement;
const queuePanel = document.getElementById("queue-panel") as HTMLElement;
const queueCounts = document.getElementById("queue-counts") as HTMLSpanElement;
const queueCurrent = document.getElementById("queue-current") as HTMLParagraphElement;
const queueProgressFill = document.getElementById("queue-progress-fill") as HTMLDivElement;
const queueToggleBtn = document.getElementById("queue-toggle-btn") as HTMLButtonElement;
const loadingView = document.getElementById("loading-view") as HTMLElement;
const emptyView = document.getElementById("empty-view") as HTMLElement;
const emptyMessage = document.getElementById("empty-message") as HTMLElement;
const problemView = document.getElementById("problem-view") as HTMLElement;
const problemId = document.getElementById("problem-id") as HTMLSpanElement;
const problemRating = document.getElementById("problem-rating") as HTMLSpanElement;
const problemTitle = document.getElementById("problem-title") as HTMLHeadingElement;
const problemLimits = document.getElementById("problem-limits") as HTMLParagraphElement;
const problemTags = document.getElementById("problem-tags") as HTMLDivElement;
const importButton = document.getElementById("import-button") as HTMLButtonElement;
const openButton = document.getElementById("open-button") as HTMLButtonElement;
const feedback = document.getElementById("feedback") as HTMLDivElement;

let currentProblem: ExtractedProblem | null = null;
let importedProblemId: string | null = null;
let backendOnline = false;
let queueRunning = false;

function setBackendStatus(online: boolean): void {
    backendOnline = online;
    statusBadge.classList.remove("status-checking", "status-online", "status-offline");
    statusBadge.classList.add(online ? "status-online" : "status-offline");
    statusText.textContent = online ? "Online" : "Offline";
    importButton.disabled = !online || !currentProblem;
}

function showFeedback(message: string, kind: "success" | "error"): void {
    feedback.textContent = message;
    feedback.classList.remove("hidden", "feedback-success", "feedback-error");
    feedback.classList.add(kind === "success" ? "feedback-success" : "feedback-error");
}

function showEmpty(message: string): void {
    loadingView.classList.add("hidden");
    problemView.classList.add("hidden");
    emptyMessage.textContent = message;
    emptyView.classList.remove("hidden");
}

function renderQueueState(state: QueueStateResponse | undefined): void {
    if (!state?.ok || !state.summary || state.summary.total === 0) {
        queuePanel.classList.add("hidden");
        queueRunning = false;
        return;
    }

    const { pending, downloading, done, failed, total } = state.summary;
    queueRunning = state.running;
    queuePanel.classList.remove("hidden");
    queueCounts.textContent = `${done}/${total} done${failed > 0 ? ` · ${failed} failed` : ""}`;

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    queueProgressFill.style.width = `${pct}%`;

    if (state.running && state.currentTitle) {
        queueCurrent.textContent = `Fetching: ${state.currentTitle}`;
        queueCurrent.classList.remove("hidden");
    } else if (state.lastError) {
        queueCurrent.textContent = state.lastError;
        queueCurrent.classList.remove("hidden");
    } else {
        queueCurrent.classList.add("hidden");
    }

    if (state.running) {
        queueToggleBtn.textContent = "Stop Batch Download";
        queueToggleBtn.disabled = false;
    } else if (pending + downloading > 0) {
        queueToggleBtn.textContent = `Start Batch Download (${pending + downloading})`;
        queueToggleBtn.disabled = !backendOnline;
    } else {
        queueToggleBtn.textContent = "All Queued Done";
        queueToggleBtn.disabled = true;
    }
}

async function pollQueueState(): Promise<void> {
    try {
        const state = (await chrome.runtime.sendMessage({
            type: "GET_QUEUE_STATE"
        })) as QueueStateResponse | undefined;
        renderQueueState(state);
    } catch {
        // Ignore transient poll errors
    }
}

function renderProblem(problem: ExtractedProblem): void {
    currentProblem = problem;
    problemId.textContent = `${problem.provider} · ${problem.providerProblemId}`;
    problemTitle.textContent = problem.title;

    if (problem.rating !== undefined) {
        problemRating.textContent = String(problem.rating);
        problemRating.classList.remove("hidden");
    } else {
        problemRating.classList.add("hidden");
    }

    const sampleCount = problem.examples.length;
    const summaryParts = [
        problem.timeLimit,
        problem.memoryLimit,
        `${sampleCount} ${sampleCount === 1 ? "sample" : "samples"}`
    ].filter(Boolean);
    problemLimits.textContent = summaryParts.join(" · ");

    problemTags.innerHTML = "";
    for (const tag of problem.tags ?? []) {
        const chip = document.createElement("span");
        chip.className = "tag";
        chip.textContent = tag;
        problemTags.appendChild(chip);
    }

    loadingView.classList.add("hidden");
    emptyView.classList.add("hidden");
    problemView.classList.remove("hidden");
    importButton.disabled = !backendOnline;
}

async function checkStatus(): Promise<void> {
    try {
        const response = (await chrome.runtime.sendMessage({
            type: "CHECK_DEVVAULT_STATUS"
        })) as BackendStatusResponse | undefined;

        setBackendStatus(Boolean(response?.online));

        if (!response?.online && currentProblem) {
            showFeedback(
                response?.error ||
                    "DevVault backend is offline. Run `npm start` inside E:\\DevVault.",
                "error"
            );
        }
    } catch (error) {
        setBackendStatus(false);
        if (currentProblem) {
            showFeedback(
                error instanceof Error
                    ? `Extension bridge error: ${error.message}`
                    : "Unable to contact extension background service worker.",
                "error"
            );
        }
    }
}

async function loadActiveTabProblem(): Promise<void> {
    const [activeTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });

    if (!activeTab?.id) {
        showEmpty("Unable to access the active tab.");
        return;
    }

    try {
        const response = (await chrome.tabs.sendMessage(activeTab.id, {
            type: "GET_EXTRACTED_PROBLEM"
        })) as ExtractProblemResponse | undefined;

        if (!response?.ok || !response.problem) {
            showEmpty(
                response?.error ||
                    "Open a Codeforces or AtCoder problem page to import it into DevVault."
            );
            return;
        }

        renderProblem(response.problem);
    } catch {
        showEmpty(
            "Open a Codeforces or AtCoder problem page (or refresh it after reloading the extension)."
        );
    }
}

queueToggleBtn.addEventListener("click", async () => {
    if (queueRunning) {
        await chrome.runtime.sendMessage({ type: "STOP_QUEUE" });
        queueToggleBtn.textContent = "Stopping...";
        queueToggleBtn.disabled = true;
    } else {
        await chrome.runtime.sendMessage({ type: "START_QUEUE" });
        queueToggleBtn.textContent = "Stop Batch Download";
    }
    setTimeout(() => void pollQueueState(), 300);
});

importButton.addEventListener("click", async () => {
    if (!currentProblem) {
        return;
    }

    importButton.disabled = true;
    importButton.textContent = "Importing...";
    feedback.classList.add("hidden");

    const response = (await chrome.runtime.sendMessage({
        type: "IMPORT_PROBLEM",
        problem: currentProblem
    })) as ImportProblemResponse;

    if (response?.ok && response.problem) {
        importedProblemId = response.problem.id;
        showFeedback(
            response.created
                ? `Imported ${response.problem.title} to DevVault!`
                : `Updated ${response.problem.title} in DevVault!`,
            "success"
        );
        openButton.classList.remove("hidden");
        importButton.textContent = "Re-sync Problem";
        importButton.disabled = false;
    } else {
        showFeedback(
            response?.error || "Failed to import problem into DevVault.",
            "error"
        );
        importButton.textContent = "Import to DevVault";
        importButton.disabled = !backendOnline;
    }
});

openButton.addEventListener("click", async () => {
    if (!importedProblemId) {
        return;
    }

    await chrome.tabs.create({
        url: `${DEVVAULT_APP_BASE}/problems/${encodeURIComponent(importedProblemId)}`
    });
});

async function init(): Promise<void> {
    await Promise.all([loadActiveTabProblem(), checkStatus(), pollQueueState()]);
    setInterval(() => void pollQueueState(), 1200);
}

void init();
