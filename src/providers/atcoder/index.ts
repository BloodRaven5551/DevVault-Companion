import type { Provider } from "../../shared/Provider";
import type { ExtractedProblem } from "../../shared/models/Problem";

import { extractAtCoderMetadata } from "./extractMetadata";
import { extractAtCoderStatement } from "./extractStatement";

export class AtCoderProvider implements Provider {
    readonly name = "atcoder";

    extractProblem(): ExtractedProblem {
        const metadata = extractAtCoderMetadata();
        const statementData = extractAtCoderStatement();

        return {
            ...metadata,
            ...statementData
        };
    }

    initialize(): void {
        console.log("[DevVault] AtCoder provider initialized.");

        try {
            const problem = this.extractProblem();
            console.log("[DevVault] Extracted Problem:", problem);
        } catch (error) {
            console.error("[DevVault] Failed to extract problem:", error);
        }
    }
}
