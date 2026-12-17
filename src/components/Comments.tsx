"use client";

import { Button } from "@makeplane/propel/components/button";
import { useState, useTransition } from "react";
import { addCommentAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import type { Comment } from "@/lib/types";
import { Avatar, timeAgo } from "./ui";

export function Comments({ taskId, items }: { taskId: number; items: Comment[] }) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();

  function send() {
    if (!body.trim()) return;
    start(async () => {
      const res = await addCommentAction(taskId, body);
      if (res.error) return toast("error", "Couldn't post comment", res.error);
      setBody("");
    });
  }

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-14 font-semibold">Comments <span className="text-12 font-normal text-tertiary">{items.length}</span></h2>
      <ul className="mb-5 space-y-4">
        {items.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar name={c.user_name} size="md" />
            <div className="min-w-0 flex-1 rounded-lg bg-layer-1 px-3 py-2">
              <div className="text-12 text-tertiary"><span className="font-medium text-primary">{c.user_name}</span> · <span suppressHydrationWarning title={c.created_at}>{timeAgo(c.created_at)}</span></div>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-13">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="rounded-lg border border-subtle p-2 transition-colors focus-within:border-accent-strong">
        <textarea
          aria-label="Write a comment" placeholder="Write a comment…  (Ctrl+Enter to send)" value={body} rows={2}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && send()}
          className="field-sizing-content max-h-60 min-h-12 w-full resize-none bg-transparent px-1 text-13 outline-none placeholder:text-placeholder"
        />
        <div className="flex justify-end"><Button variant="primary" size="sm" stretch="auto" label="Comment" loading={pending} disabled={!body.trim()} onClick={send} /></div>
      </div>
    </section>
  );
}
