import { useEffect, useMemo, useRef, useState } from "react";
import type { MeshConfig, YRoom } from "@baditaflorin/mesh-common";
import { ballotsOf, cast, type Ballot } from "./ballots";

type Props = { room: YRoom | null; config: MeshConfig };

type Prompt = { id: string; text: string; ts: number };

const SEED_PROMPTS = [
  "Never have I ever been on TV",
  "Never have I ever sung karaoke in public",
  "Never have I ever taken a taxi I couldn't afford",
  "Never have I ever sent a text to the wrong person",
  "Never have I ever lied about my age",
  "Never have I ever pretended to like a gift",
  "Never have I ever fallen asleep at work",
  "Never have I ever ghosted someone",
];

export function Feature({ room, config }: Props) {
  void config;
  const [tick, rerender] = useState(0);
  const [draft, setDraft] = useState("");
  // Prompt -> the random number of my vote on it. Only this phone knows which votes are mine.
  const mine = useRef(new Map<string, string>());

  useEffect(() => {
    if (!room) return;
    const prompts = room.doc.getArray<Prompt>("prompts");
    const votes = ballotsOf(room.doc);
    if (prompts.length === 0) {
      prompts.push(SEED_PROMPTS.map((text, i) => ({ id: `seed-${i}`, text, ts: 0 })));
    }
    const onChange = () => rerender((n) => n + 1);
    prompts.observe(onChange);
    votes.observe(onChange);
    return () => {
      prompts.unobserve(onChange);
      votes.unobserve(onChange);
    };
  }, [room]);

  // Re-derive from the live Yjs doc on every observer-driven re-render. The
  // `tick` dep is essential: seed prompts and every peer's votes are written
  // to the doc AFTER first render, and the observers above only bump `tick` —
  // memoizing on `[room]` alone froze this snapshot at the empty initial state,
  // so prompts and tallies never appeared (single-peer or across the mesh).
  const data = useMemo<{ prompts: Prompt[]; votes: Ballot[] }>(() => {
    if (!room) return { prompts: [], votes: [] };
    return {
      // Every phone that starts before it hears from the others adds the first prompts.
      prompts: room.doc
        .getArray<Prompt>("prompts")
        .toArray()
        .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i),
      votes: [...ballotsOf(room.doc).values()],
    };
  }, [room, tick]);

  if (!room) {
    return (
      <div className="nhi-screen">
        <h1>never have I ever</h1>
        <p className="nhi-status">Connecting…</p>
      </div>
    );
  }

  const present = room.peerCount + 1;

  const vote = (promptId: string, guilty: boolean) => {
    const ballotId = mine.current.get(promptId) ?? crypto.randomUUID();
    mine.current.set(promptId, ballotId);
    cast(room.doc, ballotId, { promptId, guilty });
  };

  const addPrompt = () => {
    const text = draft.trim();
    if (!text) return;
    const prompts = room.doc.getArray<Prompt>("prompts");
    prompts.push([{ id: crypto.randomUUID(), text, ts: Date.now() }]);
    setDraft("");
  };

  const removePrompt = (id: string) => {
    const prompts = room.doc.getArray<Prompt>("prompts");
    for (let i = prompts.length - 1; i >= 0; i--)
      if (prompts.get(i).id === id) prompts.delete(i, 1);
  };

  return (
    <div className="nhi-screen">
      <header className="nhi-header">
        <h1>never have I ever</h1>
        <p className="nhi-status">
          {present} player{present === 1 ? "" : "s"} · votes stay anonymous
        </p>
      </header>

      <ul className="nhi-list">
        {data.prompts.map((p) => {
          const row = data.votes.filter((v) => v.promptId === p.id);
          const myVote = ballotsOf(room.doc).get(mine.current.get(p.id) ?? "")?.guilty;
          const total = row.length;
          const guilty = row.filter((v) => v.guilty).length;
          const pct = total > 0 ? Math.round((guilty / total) * 100) : 0;
          return (
            <li key={p.id} className="nhi-card">
              <p className="nhi-prompt">{p.text}</p>
              <div className="nhi-buttons">
                <button
                  type="button"
                  className={`nhi-btn nhi-guilty ${myVote === true ? "is-active" : ""}`}
                  onClick={() => vote(p.id, true)}
                >
                  I have
                </button>
                <button
                  type="button"
                  className={`nhi-btn nhi-innocent ${myVote === false ? "is-active" : ""}`}
                  onClick={() => vote(p.id, false)}
                >
                  never
                </button>
              </div>
              <div className="nhi-meter">
                <div className="nhi-meter-fill" style={{ width: total > 0 ? `${pct}%` : "0%" }} />
                <span className="nhi-meter-label">
                  {total > 0 ? `${pct}% guilty · ${total} voted` : "no votes yet"}
                </span>
              </div>
              {p.ts > 0 && (
                <button type="button" className="nhi-rm" onClick={() => removePrompt(p.id)}>
                  remove
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <form
        className="nhi-add"
        onSubmit={(e) => {
          e.preventDefault();
          addPrompt();
        }}
      >
        <input
          placeholder="add a prompt…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={100}
        />
        <button type="submit">add</button>
      </form>
    </div>
  );
}
