import type { Provider } from "../../shared/Provider";
import type { Problem } from "../../shared/models/Problem";

import { extractMetadata } from "./extractMetadata";
import { extractStatement } from "./extractStatement";

export class CodeforcesProvider implements Provider {

    initialize(): void {

        console.log("[DevVault] Codeforces provider initialized.");

        try {
            const metadata = extractMetadata();
            const statement = extractStatement();

            const problem: Problem = {
                ...metadata,
                statement
            };

            console.log("[DevVault] Problem:", problem);

        } catch (error) {

            console.error(
                "[DevVault] Failed to extract problem:",
                error
            );

        }
    }
}