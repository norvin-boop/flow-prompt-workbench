# Publish Workbench to Chrome and Edge

## First store listings

Run `python scripts/package-store.py` to create a ZIP with `manifest.json` at its root suitable for both stores. The optional local companion scripts are in a separate helper ZIP.

1. In the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), create the first listing, upload `dist/flow-prompt-workbench-store.zip`, and select **Unlisted**. In [Microsoft Partner Center](https://partner.microsoft.com/dashboard), create an Edge extension, upload the same package, and select **Hidden**. Use the owner's developer accounts. The stores review each initial submission.
2. Use the product name **Flow Prompt Workbench** and the single purpose **Prepare and review production prompts in Google Flow**. For the listing description, describe reusable prompt presets, shot-direction review, style references, project tracking, and optional Codex and Drive helpers. The latter require Node.js and separate setup. The base prompt workflow works without these helpers.
3. Supply the [privacy notice](https://github.com/norvin-boop/flow-prompt-workbench/blob/main/docs/privacy.md), the store graphics, and permission explanations. `sidePanel` displays the Workbench sidebar. `storage` holds local project preferences and delivery status. `clipboardWrite` is used on copy actions. `nativeMessaging` connects to the optional installed Codex helper. The Flow content script links the Agent and inserts project-specific user-requested prompts. Optional localhost access connects to the local Drive helper or legacy manual Codex helper. Store builds omit GitHub polling permissions.
4. After approval, share the install links. A store installation may have a different ID. Test re-registering the local helpers with the store extension ID and keep the unpacked installation until users have saved the preset text and style images they need. Existing local browser data does not transfer to a different extension ID automatically.

Reviewer test path: Open a Google Flow project with Agent enabled, open Workbench, link the Agent box if needed, and use **Draft Shot Direction** to prepare a draft. Review the draft in Flow. The local helper features have their own opt-in setup in the project README.

## Subsequent releases from GitHub

Configure the following repository Actions settings after the initial listings are published. Keep publishing credentials in Actions secrets and limit who can push version tags.

| Store | Actions variables | Actions secrets |
| --- | --- | --- |
| Chrome Web Store | `CHROME_PUBLISHER_ID`, `CHROME_EXTENSION_ID` | `CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN` |
| Edge Add-ons | `EDGE_PRODUCT_ID` | `EDGE_CLIENT_ID`, `EDGE_API_KEY` |

For Chrome, enable the Chrome Web Store API, use an OAuth refresh token with the `chromewebstore` scope, and keep the store account's two-step verification enabled. For Edge, enable the Publish API in Partner Center and create v1.1 credentials. The Edge product GUID is distinct from its browser extension ID.

Push a version tag matching the manifest, such as `v1.10.1`, on a commit already on `main`. The [publish workflow](../.github/workflows/publish-stores.yml) builds both ZIPs and submits the store ZIP to configured stores. Stores with no configured item ID are skipped while the artifacts are still built. A successful submission begins store review. If the workflow reports a submission problem, check the marketplace draft before rerunning.

- [Chrome Web Store API](https://developer.chrome.com/docs/webstore/using-api/)
- [Microsoft Edge Add-ons API](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api)
