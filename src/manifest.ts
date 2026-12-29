import { ManifestV3Export } from "@crxjs/vite-plugin";

const manifest: ManifestV3Export = {
    manifest_version: 3,

    name: "DevVault Companion",

    version: "0.6.0",

    description: "Bridge between DevVault and competitive programming websites.",

    permissions: [
        "storage",
        "tabs",
        "alarms"
    ],

    host_permissions: [
        "http://localhost:3000/*",
        "http://127.0.0.1:3000/*"
    ],

    action: {
        default_popup: "src/popup/popup.html"
    },

    background: {
        service_worker: "src/background/serviceWorker.ts",
        type: "module"
    },

    content_scripts: [
        {
            matches: [
                "https://codeforces.com/problemset/problem/*",
                "https://codeforces.com/contest/*/problem/*",
                "https://codeforces.com/group/*/contest/*/problem/*",
                "https://codeforces.com/gym/*/problem/*",
                "https://atcoder.jp/contests/*/tasks/*"
            ],

            js: [
                "src/content/index.ts"
            ]
        },
        {
            matches: [
                "https://codeforces.com/problemset/submit*",
                "https://codeforces.com/contest/*/submit*",
                "https://atcoder.jp/contests/*/submit*"
            ],

            js: [
                "src/content/submitHelper.ts"
            ]
        }
    ]
};

export default manifest;
