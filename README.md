# Flow Prompt Workbench 1.10.0

A Chrome and Microsoft Edge sidebar with saved Google Flow Agent prompts.

## Install or update

1. Extract the ZIP to a permanent folder. To update an unpacked installation, replace its files in the same folder, then use **Reload** on the extension’s card. Keeping the folder preserves the browser’s extension identity and local data.
2. For a new installation, open `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, click **Load unpacked**, and select the folder containing `manifest.json`.
3. Open or refresh a Google Flow project and turn on **Agent**. Expand its panel. Open **Flow Prompt Workbench** from the browser’s Extensions menu. The sidebar indicator turns green when it finds the Agent composer.
4. If the indicator is red, click **Link Agent box**, then click inside the Agent prompt field in Flow within 30 seconds. The sidebar confirms when the composer is ready. **Prompt Preview** also offers **Copy Prompt**. Existing Flow drafts are preserved.

## GitHub update checks

Unpacked builds check the public `main` branch on GitHub about every 10 minutes while the browser is running. When the manifest has a higher version, the browser toolbar shows **NEW** and the sidebar offers **Download Update ZIP**. The check reads the public manifest and requires no GitHub account.

Click **Update** beside the sidebar version to check immediately. It changes to **Up to date** when the installed build is current, or **Update to v…** when a newer build is ready. Click the versioned button to open the download. Under **Presets & Settings → Extension Updates**, you can also use **Check Now** or turn off scheduled checks. For unpacked installations, extract the ZIP and replace the files in the same local extension folder, then select **Reload** in the browser’s Extensions page. Keeping the folder preserves the extension identity and local data. GitHub checks do not install code. Chrome Web Store, Edge Add-ons, or managed distribution can provide browser-managed installation of updates.

When shipping an update through GitHub, bump `manifest.json`’s version and push the completed change to `main`. Commits that leave the version unchanged do not trigger a new-version notice. The ZIP link downloads the current `main` snapshot.

Store builds use browser-managed updates. **Update** asks the browser to check. When a version has been downloaded, **Install v…** lets you restart Workbench when your active work is complete. Users who install from a store update through that store. See [Store publishing](docs/store-publishing.md) for the first listings and tagged GitHub releases.

## Project setup

**Inputs** contains Project Setup and the ordered Workflow. The workflow rail highlights the open stage, and each stage expands to show its actions. **Script & more settings** contains the script, clip length, demographic, and upload folder. **Presets & Settings** contains AI Review & Automation, Style Library, Edit Presets, and Appearance. **Output** shows the active project’s status and delivery file.

- Choose the video model, clip length and audio mode. **Character dialogue** directs on-screen speech with lip-sync. **Voice-over narration** directs off-screen narration and silent character performance. **No spoken audio** leaves out dialogue and narration. A project with the old combined speech checkbox enabled asks for an explicit audio choice.
- **Demographic (MC)** sets the lead as a young or older adult woman or man. **Aspect Ratio** can request native 9×16 or 16×9 framing, or a 9×16 source composed for a 1×1 or 4×5 crop in editing. These selections carry into the relevant Flow prompts and AI reviews. Existing projects keep script-defined casting and Flow’s framing setting until you select an option.
- Enter the script or supply it in the Flow Agent session.
- Use **Style Library** to save a named image such as Papercraft or Claymation, then select it in **Visual style**. Click the thumbnail or the library’s **View** button to inspect it with Fit, Actual size, zoom, and drag-to-pan controls. Styles are stored in this browser profile and are available across its Flow projects.
- Add a Google Drive folder URL under **Upload folder** to prefill **Upload link here** in Output. Either field updates the same project setting.

## Workflow

1. **Character and Location Sheets.** With a saved style selected and an empty composer in the expanded Flow Agent panel, click **Generate Images**. If Flow puts the image in project assets, Workbench selects that upload through **Add ingredients**. It sends one request after it verifies the ingredient in the draft. Flow may still ask you to confirm generation credits. If attachment verification fails, Workbench leaves the prompt in the Agent when possible so you can choose the image and send it. With no saved style selected, **Generate Images** prepares a draft. Review the resulting sheets and tell the Agent which you approve. Rename the approved assets with the agreed numbering, such as **Char 1**, **Char 2**, **Loc 1**, and **Loc 2**.
2. **Shot Direction.** Draft the plan for Veo or Omni and the chosen audio mode. Tell the Agent which plan you approved in that same session.
3. **Start Frames.** Attach any extra opening-frame references in Flow. Generate remaining frames for the approved plan. Use **Add 2 More Start Frames in Between Scenes** to request two frames at existing internal cuts per multi-shot clip. Review and confirm approved frames before renaming.
4. **Video.** Generate remaining first takes from approved start frames. Tell the Agent which takes are approved and which need revisions. Give the exact title and notes for each flagged take. Use **Revise Takes With Notes** to request fresh versions.
5. **Delivery.** Ask the Agent to collect the approved finals. Verify and download the collection in Flow, then add it under Output.

The remaining workflow buttons prepare drafts. Review and send them in Flow. Keep approvals, selections, and revision notes in the same Agent session. Use **Agentic Assist** under **Shot Direction** to have Codex audit the plan before approving it.

## Output and delivery

1. **Projects** shows cards for open and previously seen Flow projects in this browser profile. Open tabs can show visible Agent activity and a media thumbnail when available. Click a card to switch to the project’s tab or reopen it. The card shows the Google account Flow exposes, or the account slot in the project URL. Use **Label active project’s account** to set an explicit label. Project names, links, and account labels are stored locally. Refresh Flow tabs that were already open when you updated the extension so Workbench can discover them. **Delivery** is for the active project.
2. **Delivery ZIP** accepts the downloaded approved ZIP or one or more approved MP4, MOV, WebM, or M4V files. Workbench can package selected videos up to 4 GB into a ZIP. **Download ZIP** retrieves the project’s attached copy. The ZIP stays in this browser profile and is associated with that Flow project.
3. Paste the destination Drive folder URL in **Upload link here**. Connect the account and authorize that folder in **Presets & Settings → Google Drive Account**. Click **Send** once it is enabled. Progress advances as Google acknowledges upload chunks. **View uploaded ZIP** appears after Google confirms the file in the selected folder.
4. Direct Send supports ZIPs up to 512 MB. For a larger ZIP or an unconnected account, use **Download ZIP** and **Open folder**, then upload through Drive. If a prior attempt was unconfirmed, check the folder before unlocking a retry.

## Connect Google Drive

Workbench uses Google Picker to obtain access to a specific destination folder. It uses the Google Drive API for uploads. This works with Chrome or Edge through a local helper and requires a Google Cloud Desktop OAuth client.

1. In a Google Cloud project you or your team controls, enable the **Google Drive API** and **Google Picker API**. Configure the Google Auth consent screen and allow the intended Google account to authorize the app. If your app is in external testing, add that account as a test user. Create an OAuth client of type **Desktop app** and download its JSON file. Store the file outside the extension and outside the public repository.
2. Install Node.js 22 or later if needed. In the extracted Workbench folder, open a terminal and start the helper. In **Presets & Settings → Google Drive Account**, use **Copy Extension ID** for the second argument.

   ```powershell
   node drive-bridge.mjs "C:\path\to\desktop-oauth.json" "YOUR_EXTENSION_ID"
   ```

3. Paste the intended Drive folder URL into **Upload link here** in Output. Back in **Google Drive Account**, enter the pairing code from the helper terminal and select **Connect or Change Google Account**. Allow the localhost permission. Sign in to Google, grant the per-file Drive permission, and select the destination folder in Google Picker. Return to Workbench and verify its displayed account and approved folder.
4. Keep the helper running while sending ZIPs. The helper holds Google tokens in memory on your computer. Closing it clears that session, and restarting it generates a new pairing code. Use **Connect or Change Google Account** to authorize a different folder or account. Workbench checks upload permission on the exact folder each time you send.

## AI Review & Automation

**Browser-capable assistant.** Choose the first checkpoint and select **Copy Browser Automation Brief**. Paste it into an assistant that has browser controls, then authorize the run in that assistant. The brief directs the assistant to assess the visible outputs, decide whether to proceed, send one Flow request per approved checkpoint, and stop on the first failure or uncertain result. The external assistant controls the browser and is responsible for following the brief. Delivery remains in Output.

**Chat-only assistant.** Open **Chat-only review relay** and choose the checkpoint. Copy the review request and supply the relevant Flow evidence to your assistant, including actual images or video for visual review. Paste the assistant’s returned JSON decision into **Assistant’s decision**, then click **Apply Decision**.

- **Advance** scopes the next Flow prompt to the assets or plan the assistant approved. With **Send an approved next step once** enabled, the extension attempts one submission through the expanded Agent’s visible Send control. With the option off, it prepares a draft for you to send.
- **Hold** leaves the run at the same checkpoint. Send additional evidence to the reviewer before applying a new decision.
- **Stop** ends the relay. A visible Flow error, interrupted request, or uncertain submission also stops it. Check the Flow Agent before starting another run. The extension does not retry a submission.

The relay uses your existing assistant chat through the clipboard. Open a review at the next checkpoint only after Flow shows the result of the previous request. The extension cannot monitor failures Flow does not expose in the visible interface.

## Agentic Assist with personal Codex

Workbench uses your local Codex sign-in to review a written shot plan. The browser starts the helper on demand after one-time Windows setup. No pairing code or terminal is needed after setup. Each specialist uses their own Codex account. The script, approved sheet assignments, and planning instructions are sent to Codex when the specialist starts an audit.

For a store installation, download and extract the [Workbench source ZIP](https://github.com/norvin-boop/flow-prompt-workbench/archive/refs/heads/main.zip) to a permanent folder for the one-time Codex and Drive helper setup. You can also use the helper ZIP from the release workflow. Open the store-installed sidebar when copying the extension ID. Store extension updates do not replace your local helper files.

1. Install Node.js 22 or later and the [Codex CLI](https://learn.chatgpt.com/docs/codex/cli). Run `codex login status` in a terminal. If the CLI is signed out, run `codex login`.
2. In **Presets & Settings → AI Review & Automation → Agentic Assist · Personal Codex → One-time setup & manual pairing**, select **Copy Windows Setup Command**. Run it from the extracted extension folder. This registers the helper for your current Windows user in Chrome and Edge, with access limited to the copied extension ID. If the install script is blocked because it was downloaded, review it locally and unblock the trusted script file before retrying. Your organization's PowerShell and browser policies still apply.
3. Reopen Workbench or select **Check Connection**. The status should say **Connected to your local Codex sign-in**. Keep Workbench in the same folder when upgrading it. If you move the folder or install under another extension ID, run setup for that copy. If setup cannot find `codex.exe`, supply its full path via `-CodexExe`.
4. Under **Inputs → Workflow → Shot Direction → Audit with My Codex**, paste Flow's draft and the approved `Char` and `Loc` assignments. Enter the script here if it was supplied only in Flow. Select **Run Codex Audit**.
5. If Codex suggests changes, **Insert Revision in Flow** prepares a draft in the linked Flow Agent composer. Review and send it yourself. You can paste the revised Flow plan back in for another audit.

### Manual connection

If automatic Windows setup is unavailable, use **Copy Extension ID** and run the existing Node.js helper from the extracted extension folder:

   ```powershell
   node codex-bridge.mjs "YOUR_EXTENSION_ID"
   ```

If the helper cannot find the CLI, pass its executable path as a second argument. Enter the printed pairing code and select **Pair Manually**. Keep the terminal open. A restarted helper prints a new code.

Agentic Assist reviews the written plan. Review generated media in Flow to verify the actual performance, continuity, and edit timing. The helper runs one audit at a time and stops on failure.

## Presets and appearance

**Edit Presets** saves your preferred wording. Shot direction, video generation, and revision prompts have independent presets for each audio mode. The extension adds the relevant project context when preparing a prompt.

The navy glass theme uses **Dark** by default. Choose **System**, **Light**, or **Dark** under **Appearance**. Appearance, presets, project settings, and style images are saved locally in the browser profile. Chrome and Edge each maintain their own library.

