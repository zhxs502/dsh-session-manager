# dsh-session-manager

Adds what DeepSeek Harness's built-in sidebar is missing: **expand-all, multi-select, bulk archive, real delete**.

No separate panel and no replacement list — the features live on the shipped session rows.

## Install

```bash
dsh plugin --profile web add github:zhxs502/dsh-session-manager
```

Or use the prebuilt tarball from the release (no source clone):

```bash
dsh plugin --profile web add https://github.com/zhxs502/dsh-session-manager/releases/download/v1.0.2/dsh-session-manager-1.0.2.tgz
```

Reload the page afterwards. Host-side changes need a dsh restart.

## Usage

The **`…` menu** on each session row gains two entries, placed before the shipped "Archive":

- **Select** — enter multi-select; checkboxes appear at the start of each row
- **Delete…** — select that row and arm the two-step confirmation (nothing is erased yet)

**Sidebar footer** (next to Settings): **Expand all**. It does not touch the shipped expand state; it clicks the built-in "show N more" button repeatedly until every group is open.

**Bottom action bar** (appears in the lower-left while multi-select is on):

| Selection | Buttons |
|---|---|
| All not archived | Select all / Archive / Unarchive / Delete / Clear |
| All archived | Unarchive / Clear |
| Mixed | Red notice "Archived and not-archived sessions cannot be handled together"; every action is disabled |

Delete takes two clicks. It erases the session log on disk and **cannot be undone**.

## Requirements

- dsh `>=0.2.2-rc.5` (declared in `engines.dsh`)
- Web and Desktop both work; the Windows path retries when a log file is still held open

## How it works

- Parasitic on four slots: `sidebar.workspaces.session.menu.item`, `sidebar.session.row.leading`, `sidebar.footer.action`, `shell.overlay`
- The shipped row leaves the leading cell blank for archived sessions, so no slot can reach it — that one cell gets a checkbox via DOM (`MutationObserver` plus a periodic sweep that restores it after React re-renders)
- Deletes go through a Host route of its own, `/api/session-manager/op`: DSH exposes no public session-delete API, so the plugin touches the store directly
- That route only accepts loopback, same-origin, `application/json` requests

## License

MIT