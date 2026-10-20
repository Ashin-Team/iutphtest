import { resources } from "../catalog.js";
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

    const publishedCatalog = new Set(
      resources.filter((r) => r.published).map((r) => r.id),
    );
    let allPublishedAvailable = true;
    let availableCount = 0;
    let heldReviewCount = 0;
    const courseSummary = new Map<
      string,
      { total: number; available: number; published: number }
    >();

    for (const r of discovered.resources) {
      const isPublished = publishedCatalog.has(r.id);
      if (r.available) {
        availableCount++;
      } else if (isPublished) {
        allPublishedAvailable = false;
      } else {
        heldReviewCount++;
      }

      const c = courseSummary.get(r.courseId) ?? {
        total: 0,
        available: 0,
        published: 0,
      };
      c.total++;
      if (isPublished) c.published++;
      if (r.available) c.available++;
      courseSummary.set(r.courseId, c);
    }

    console.log("\n[verify:iutbox] Course breakdown:");
    for (const [courseId, stats] of courseSummary) {
      console.log(
        `  - ${courseId}: ${stats.available}/${stats.published} published available (${stats.total} total cataloged)`,
      );
    }

    console.log(
      `\n[verify:iutbox] Overall: ${availableCount}/${publishedCatalog.size} published curated resources available (${heldReviewCount} held for publication review).`,
    );

    const smallestAvailable = [...discovered.resources]
      .filter((r) => r.available && r.directUrl && r.sizeBytes !== null)
      .sort((a, b) => (a.sizeBytes ?? 0) - (b.sizeBytes ?? 0))[0];

    if (smallestAvailable && smallestAvailable.directUrl) {
      const headRes = await verifyDirectFileHead(
        smallestAvailable.directUrl,
        config.share,
        fetch,
        smallestAvailable.catalogFilename?.slice(
          smallestAvailable.catalogFilename.lastIndexOf("."),
        ) ?? undefined,
      );
      if (headRes.ok) {
        console.log(
          `[verify:iutbox] HEAD check passed for [${smallestAvailable.id}] (${smallestAvailable.resolvedFilename}): Content-Type=${headRes.contentType}, Content-Length=${headRes.contentLength}, Content-Disposition=${headRes.contentDisposition ?? "none"}`,
        );
      } else {
        allPublishedAvailable = false;
        console.error(
          `[verify:iutbox] HEAD check failed for [${smallestAvailable.id}]: ${headRes.message}`,
        );
      }
    }

    if (!allPublishedAvailable) {
      process.exit(2);
    }
    console.log(
      `[verify:iutbox] All ${publishedCatalog.size} published curated resources verified (${heldReviewCount} held for review).`,
    );
  } catch (err) {
    console.error(
      `[verify:iutbox] Verification failed: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exit(1);
  }
}

void main();
