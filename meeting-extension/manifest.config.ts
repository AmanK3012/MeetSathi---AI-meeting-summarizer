import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
    manifest_version: 3,
    name: "Meetसाथी AI",
    version: "1.0.0",

    action: {
        default_popup: "index.html",
    },
    icons: {
        "16": "Logo_New.png",
        "48": "Logo_New.png",
        "128": "Logo_New.png"
    },
    "permissions": [
        "tabCapture",
        "activeTab",
        "storage",
        "scripting",
        "audioCapture"
    ],

    background: {
        service_worker: "src/background.ts",
        type: "module"
    },

    host_permissions: [
        "https://meet.google.com/*"
    ],

    content_scripts: [
        {
            matches: ["https://meet.google.com/*"],
            js: ["src/content.ts"]
        }
    ]
});