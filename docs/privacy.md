# Flow Prompt Workbench privacy notice

Flow Prompt Workbench helps users prepare prompts and review production work in Google Flow.

## Data on your device

Workbench stores your project settings, script, custom presets, style reference images, project links and account labels, delivery files, and workflow status in browser-profile storage. It reads relevant details from the open Google Flow project so it can link the Agent composer, display project status, and carry out the action you select. Browser-local data is specific to the installed extension and browser profile. Removing the extension or clearing its data removes its browser-local copy. Files already saved elsewhere remain in those locations.

## Services you choose to use

- **Google Flow** receives the prompts and reference assets you add or send through Workbench. Google handles them under its own terms and privacy policy.
- **Codex** receives the script, written shot plan, approved sheet assignments, and audit instructions when you run a Codex audit. This optional feature uses a local helper and your Codex CLI sign-in. The browser extension does not receive your Codex password or login token. When using the manual review relay, you choose which assistant receives the material you copy.
- **Google Drive** receives the delivery ZIP and its filename when you choose to upload through an authorized account. The optional local Drive helper uses Google OAuth and Picker for the destination folder. The helper holds authorization tokens in memory and checks the folder before uploading.
- **GitHub** receives requests for the public extension manifest from unpacked builds with update checks enabled. These requests do not include your project contents or GitHub credentials. Store builds use the browser's update mechanism.

Workbench does not include advertising or a telemetry service operated by the project. You can turn off unpacked update checks, stop the optional helpers, or disconnect the Drive account in Workbench. Data already sent to another service is managed through that service.

To report a privacy issue, contact the maintainer through the [Flow Prompt Workbench repository](https://github.com/norvin-boop/flow-prompt-workbench). Keep scripts, account details, and other private project information out of public reports.
