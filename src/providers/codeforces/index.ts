import type { Provider } from "../../shared/Provider";
import type { ProblemMetadata } from "../../shared/models/ProblemMetadata";

export class CodeforcesProvider implements Provider {

    initialize(): void {

        console.log("[DevVault] Codeforces provider initialized.");

        const metadata = this.extractMetadata();

        console.log(metadata);

    }

    extractMetadata(): ProblemMetadata {

        const path = window.location.pathname;

        const match = path.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/);

        if (!match) {
            throw new Error("Unable to determine problem from URL.");
        }

        const titleElement =
            document.querySelector(".title");

        if (!titleElement) {
            throw new Error("Problem title not found.");
        }

        const title =
            titleElement.textContent!
                .replace(/^\d+[A-Za-z0-9]*\.\s*/, "")
                .trim();

        return {
            contestId: Number(match[1]),
            problemIndex: match[2],
            title
        };

    }

}