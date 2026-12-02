/**
 * A parity fixture's version stamp vs the pinned system. The daily content sync (content-sync.yml) moves the pin
 * itself and writes sync-report.json; in THAT run a fixture still at the pin it moved FROM is expected, not a failure:
 * the sync's pull request says to carry or re-export the fixtures, and its CI (no report there) holds the merge.
 * Returns a node:test `skip` value: false, or the reason.
 */
import { existsSync, readFileSync } from "node:fs";

export function parityPinSkip(fixtureVersion, systemVersion, reportUrl = new URL("../sync-report.json", import.meta.url)) {
  if (fixtureVersion === systemVersion || !existsSync(reportUrl)) return false;
  let changes;
  try { changes = JSON.parse(readFileSync(reportUrl, "utf8")).changes ?? []; } catch { return false; }
  const moved = changes.some(c => c.dir === "sr2e-foundryvtt" && c.from?.tag === `v${fixtureVersion}` && c.to?.tag === `v${systemVersion}`);
  return moved ? `this sync moves the system pin v${fixtureVersion} → v${systemVersion}: carry or re-export the parity fixtures before merging` : false;
}
