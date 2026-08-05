import { CodeforcesProvider } from "../providers/codeforces";

console.log("[DevVault] Content script loaded.");

const hostname = window.location.hostname;

switch (hostname) {

    case "codeforces.com": {

        const provider = new CodeforcesProvider();

        provider.initialize();

        break;
    }

    default:
        console.log("[DevVault] Unsupported website:", hostname);

}