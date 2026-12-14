/**
 * Pure rules for the three status tracks (PRD section 11). Every gate the bot
 * shows a button for is decided here, and the database claims mirror them.
 */

export type TrackState = {
  draftStatus: string;
  siteStatus: string;
  emailStatus: string;
  contentHash?: string | null;
  publishedHash?: string | null;
  testedHash?: string | null;
  archived?: boolean | null;
};

/** Once the newsletter is sending or sent (or may have been), its content is frozen. */
export function isEmailFrozen(c: TrackState) {
  return ["sending", "sent", "send_failed"].includes(c.emailStatus);
}

export function needsRepublish(c: TrackState) {
  return c.siteStatus === "live" && c.publishedHash !== c.contentHash;
}

export function canRefine(c: TrackState) {
  return (
    !c.archived &&
    c.draftStatus === "drafted" &&
    c.siteStatus !== "publishing" &&
    !isEmailFrozen(c)
  );
}

export function canApprove(c: TrackState) {
  if (c.archived || c.draftStatus !== "drafted" || !c.contentHash) return false;
  if (isEmailFrozen(c)) return false;
  if (c.siteStatus === "unpublished" || c.siteStatus === "publish_failed") return true;
  return needsRepublish(c);
}

export function canSendTest(c: TrackState) {
  return (
    !c.archived &&
    c.siteStatus === "live" &&
    !needsRepublish(c) &&
    (c.emailStatus === "untested" || c.emailStatus === "test_sent")
  );
}

/** The Send button: site live, test sent, and all three hashes identical. */
export function canSend(c: TrackState) {
  return (
    !c.archived &&
    c.siteStatus === "live" &&
    c.emailStatus === "test_sent" &&
    Boolean(c.contentHash) &&
    c.contentHash === c.publishedHash &&
    c.contentHash === c.testedHash
  );
}

/** What changes when the draft content changes (PRD 11.4). */
export function afterContentChange(c: TrackState): Partial<TrackState> {
  if (c.emailStatus === "test_sent") return { emailStatus: "untested" };
  return {};
}
