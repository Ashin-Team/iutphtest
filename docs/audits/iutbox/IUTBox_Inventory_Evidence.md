# IUTBox Public Share Inventory Re-Audit — Network & HTTP Protocol Evidence

> [!NOTE]
> **Audit Snapshot Notice:** This document represents empirical audit evidence captured on 2026-10-19 against Nextcloud WebDAV share `4sEf8iFHzTbo23e` on branch `audit/iutbox-inventory-reaudit-2026-10-20`. Retained unmodified as foundational audit evidence; see [`README.md`](../../../README.md) for current repository documentation.

**Share URL**: `https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e`  
**DAV Root**: `https://iutbox.iut.ac.ir/public.php/dav/files/4sEf8iFHzTbo23e/`  
**Audit Run Timestamps**: Start: `2026-10-19T21:14:01.957Z`, End: `2026-10-19T21:14:42.983Z`  
**Auditor Environment**: Node.js v22.18.0, Native Fetch, cURL 8.21.0, PowerShell 5.1 on Windows 11.  

> [!NOTE]
> All raw server captures referenced below are committed in `docs/audits/iutbox/raw/` to ensure complete portability and self-contained reproducibility without reliance on scratch environments.

## 1. Network Execution Summary

- **Method A (Public Landing Page GET)**:
  - HTTP Status: `200 OK`
  - Server Total Zip Payload: `486978155` bytes (extracted from `initial-state-core-public-page-menu`)
  - Root Display Name: `"sina"` (extracted from `initial-state-files_sharing-filename`)
  - Raw Evidence File: `docs/audits/iutbox/raw/landing_page.html`

- **Method B (Recursive PROPFIND Depth: infinity)**:
  - Target: `https://iutbox.iut.ac.ir/public.php/dav/files/4sEf8iFHzTbo23e/`
  - Headers: `Depth: infinity`, `Content-Type: application/xml; charset=utf-8`
  - Status: `HTTP/1.1 207 Multi-Status`
  - Raw XML Size: `127` responses, 96,669 bytes XML
  - Parsed Nodes: 1 root directory + 40 subfolders + 86 leaf files = 127 total `<d:response>` elements
  - Raw Evidence File: `docs/audits/iutbox/raw/propfind_infinity.xml`

- **Method C (Independent Breadth-First Depth: 1 Traversal)**:
  - Total Directories Scanned: **41**
  - Requests Succeeded: **41 / 41 (100%)** returning `207 Multi-Status`
  - Discovered Subfolders: **40** (exact match with Method B)
  - Discovered Leaf Files: **86** (exact match with Method B)
  - Raw Request Log: `docs/audits/iutbox/raw/live_audit_raw.json`

- **Method D (Direct File HEAD Verification)**:
  - Files Tested: **86 / 86 (100% coverage)**
  - Status Code: **86 / 86 returned HTTP 200 OK**
  - Content-Length Match: **86 / 86 exact byte matches** against WebDAV `getcontentlength`
  - Failures / Retries: 0 failures, 0 retries needed

- **Method E (Range GET Signature Verification)**:
  - Sample Selection: 4 distinct files testing each format category present on the share
  - Status Code: All 4 returned `HTTP/1.1 206 Partial Content` with `Content-Range: bytes 0-15/...`
  - File 1 (PDF): `Lectures.pdf` -> Hex: `255044462d312e37` (ASCII: `%PDF-1.7`) -> VALID
  - File 2 (DOCX): `گزارشکار پراش اشعه ایکس.docx` -> Hex: `504b030414000600` (ASCII: `PK\x03\x04`) -> VALID ZIP
  - File 3 (XLSX): `Book1-مالوس.xlsx` -> Hex: `504b030414000600` (ASCII: `PK\x03\x04`) -> VALID ZIP
  - File 4 (JPG): `Screenshot_20260201_232100_Chrome.jpg` -> Hex: `ffd8ffe101ab4578` (ASCII: `\xFF\xD8\xFF`) -> VALID JPEG

- **Method G (Stability / Concurrency Check)**:
  - Initial Root ETag: `"6ad4bf98ec958"`
  - Final Root ETag: `"6ad4bf98ec958"` (Identical)
  - Root Children Count: Initial: 3 folders, Final: 3 folders (Identical)

## 2. Git Branch and Single Working Tree Configuration

- **Sole Project Workspace**: `E:\university\iutphtest`
- **Checked-Out Branch**: `audit/iutbox-inventory-reaudit-2026-10-20`
- **Base Commit SHA**: `43544a7e127533f761a263a26adfc839feefc721` (origin/main)
- **Hero Branch**: `feat/kinetic-physics-hero` is unmodified at commit `3615142fbaf67d3292a40d77b8edddfa5239f736`.
- **Secondary Worktree**: Unregistered and removed without `--force`.

## 3. Automated Invariant Execution

All 30 invariants pass using the local files. Run command:
```bash
node docs/audits/iutbox/validate-invariants.mjs
```
