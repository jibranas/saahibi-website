"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type PublishTarget = { id: string; hash: string; republish: boolean };

export default function PublishButton({ target, title }: { target: PublishTarget; title: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "started">("idle");
  const [error, setError] = useState<string | null>(null);
  const label = target.republish ? "Republish" : "Publish";

  const publish = async () => {
    const confirmed = window.confirm(
      `${label} "${title}" to saahibi.com? This commits to GitHub and deploys. Subscribers are not emailed.`
    );
    if (!confirmed) return;

    setState("busy");
    setError(null);
    const res = await fetch(`/api/admin/drafts/${target.id}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hash: target.hash }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState("idle");
      setError(data.error || "Couldn't start publishing");
      return;
    }
    setState("started");
    router.refresh();
  };

  if (state === "started") {
    return <span className="text-xs text-particle">Publishing… follow along in Telegram</span>;
  }

  return (
    <>
      <button
        type="button"
        onClick={publish}
        disabled={state === "busy"}
        className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {state === "busy" ? "Starting…" : label}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </>
  );
}
