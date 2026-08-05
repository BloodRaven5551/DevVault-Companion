import { ManifestV3Export } from "@crxjs/vite-plugin";

const manifest: ManifestV3Export = {
    manifest_version: 3,

    name: "DevVault Companion",

    version: "0.1.0",

    description: "Bridge between DevVault and competitive programming websites.",

    permissions: [
        "storage",
        "tabs"
    ],

    host_permissions: [
        "http://localhost:3000/*"
    ],

    action: {
        default_popup: "src/popup/popup.html"
    },

    background: {
        service_worker: "src/background/index.ts",
        type: "module"
    },

    content_scripts: [
        {
            matches: [
                "https://codeforces.com/problemset/problem/*",
                "https://codeforces.com/contest/*/problem/*"
            ],

            js: [
                "src/content/index.ts"
            ]
        }
    ]
};

export default manifest;