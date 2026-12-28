import type { Provider } from "../../shared/Provider";
import type { ExtractedProblem } from "../../shared/models/Problem";

import { extractMetadata } from "./extractMetadata";
import { extractStatement } from "./extractStatement";

export class CodeforcesProvider implements Provider {
    readonly name = "codeforces";

    extractProblem(): ExtractedProblem {
        const metadata = extractMetadata();
        const statementData = extractStatement();

        return {
            ...metadata,
            ...statementData
        };
    }

    initialize(): void {
        console.log("[DevVault] Codeforces provider initialized.");

        try {
            const problem = this.extractProblem();
            console.log("[DevVault] Extracted Problem:", problem);
        } catch (error) {
            console.error("[DevVault] Failed to extract problem:", error);
        }
    }
}
