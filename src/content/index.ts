import type { Provider } from "../shared/Provider";
import type {
    ExtensionMessage,
    ExtractProblemResponse
} from "../shared/types";
import { CodeforcesProvider } from "../providers/codeforces";
import { AtCoderProvider } from "../providers/atcoder";

console.log("[DevVault] Content script loaded.");

function createProvider(hostname: string): Provider | null {
    switch (hostname) {
        case "codeforces.com":
            return new CodeforcesProvider();
        case "atcoder.jp":
            return new AtCoderProvider();
        default:
            console.log("[DevVault] Unsupported website:", hostname);
            return null;
    }
}

const provider = createProvider(window.location.hostname);

if (provider) {
    provider.initialize();
}

chrome.runtime.onMessage.addListener(
    (
        message: ExtensionMessage,
        _sender,
        sendResponse: (response: ExtractProblemResponse) => void
    ) => {
        if (message.type !== "GET_EXTRACTED_PROBLEM") {
            return;
        }

        if (!provider) {
            sendResponse({
                ok: false,
                error: "This website is not supported by DevVault Companion."
            });
            return;
        }

        try {
            const problem = provider.extractProblem();
            sendResponse({ ok: true, problem });
        } catch (error) {
            sendResponse({
                ok: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Failed to extract problem."
            });
        }
    }
);
