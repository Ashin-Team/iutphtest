import { loadConfig } from "../server/config.js";
import {
  discoverShareResources,
  verifyDirectFileHead,
} from "../server/webdav.js";

async function main() {
  const config = loadConfig();
  if (!config.configured || !config.share) {
    console.error(
      `[verify:iutbox] Not configured: ${config.configError ?? "IUTBOX_SHARE_URL is not set."}`,
    );
    process.exit(1);
  }

  console.log(
    `[verify:iutbox] Checking WebDAV endpoint on host: ${config.share.shareHost}`,
  );

  try {
    const discovered = await discoverShareResources(config.share);
    console.log(
      `[verify:iutbox] Total validated WebDAV entries in share: ${discovered.validatedEntries.length}`,
    );

    let allAvailable = true;
    for (const r of discovered.resources) {
      if (!r.available) {
        allAvailable = false;
      }
      console.log(
        `- [${r.id}] ${r.title}: status=${r.status}, available=${r.available}, file=${r.resolvedFilename ?? "-"}, size=${r.sizeBytes ?? "-"}, mime=${r.mimeType ?? "-"}`,
      );
    }

    const smallestAvailable = [...discovered.resources]
      .filter((r) => r.available && r.directUrl && r.sizeBytes !== null)
      .sort((a, b) => (a.sizeBytes ?? 0) - (b.sizeBytes ?? 0))[0];

    if (smallestAvailable && smallestAvailable.directUrl) {
      const headRes = await verifyDirectFileHead(
        smallestAvailable.directUrl,
        config.share,
      );
      if (headRes.ok) {
        console.log(
          `[verify:iutbox] HEAD check passed for [${smallestAvailable.id}] (${smallestAvailable.resolvedFilename}): Content-Type=${headRes.contentType}, Content-Length=${headRes.contentLength}, Content-Disposition=${headRes.contentDisposition ?? "none"}`,
        );
      } else {
        allAvailable = false;
        console.error(
          `[verify:iutbox] HEAD check failed for [${smallestAvailable.id}]: ${headRes.message}`,
        );
      }
    }

    if (!allAvailable) {
      process.exit(2);
    }
    console.log("[verify:iutbox] All 10 curated resources verified.");
  } catch (err) {
    console.error(
      `[verify:iutbox] Verification failed: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exit(1);
  }
}

void main();
