import type { Provider } from "../../shared/Provider";
import CodeforcesProvider from "../providers/codeforces";

export class CodeforcesProvider implements Provider {

    initialize(): void {

        console.log("[DevVault] Codeforces provider initialized.");

        console.log("Current URL:", window.location.href);

        console.log("Page Title:", document.title);

    }

}