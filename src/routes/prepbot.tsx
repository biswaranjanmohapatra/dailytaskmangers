import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Btn, Chip, Panel, SectionHead, inputClass } from "@/components/ui/primitives";
import { SUGGESTIONS, askPrepBot } from "@/lib/prepbot";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/prepbot")({
  head: () => ({
    meta: [
      { title: "PrepBot — SDE Prep OS" },
      {
        name: "description",
        content:
          "Offline assistant that answers questions about today's plan, progress percentages, streaks and the revision queue using your saved data only.",
      },
      { property: "og:title", content: "PrepBot — SDE Prep OS" },
      {
        property: "og:description",
        content: "Ask about your plan and progress — answered from your own saved data.",
      },
    ],
  }),
  component: PrepBotPage,
});

type Msg = { role: "you" | "bot"; text: string; lines?: string[] };

function PrepBotPage() {
  const { state } = useStore();
  const [input, setInput] = useState("");
  const [log, setLog] = useState<Msg[]>([
    {
      role: "bot",
      text: "I'm PrepBot. I read only your saved progress, so every number here is real.",
      lines: ["Pick a suggestion below or type a question."],
    },
  ]);

  const send = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const reply = askPrepBot(q, state);
    setLog((prev) => [...prev, { role: "you", text: q }, { role: "bot", ...reply }]);
    setInput("");
  };

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Offline assistant</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">PrepBot</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rule-based and fully local. No external service, and it never invents progress.
        </p>
      </Panel>

      <Panel className="space-y-2.5 p-4">
        {log.map((m, i) => (
          <div key={i} className={m.role === "you" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={`max-w-[85%] rounded-xl border-2 border-border p-3 ${
                m.role === "you" ? "bg-grape text-grape-foreground" : "bg-card"
              }`}
            >
              <p className="text-sm font-bold">{m.text}</p>
              {m.lines?.length ? (
                <ul className="mt-1.5 space-y-0.5">
                  {m.lines.map((l, j) => (
                    <li key={j} className="font-mono text-[0.7rem] leading-snug">
                      • {l}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <input
            className={inputClass}
            placeholder="Ask about your plan or progress…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send(input)}
          />
          <Btn onClick={() => send(input)}>Ask</Btn>
        </div>
      </Panel>

      <SectionHead title="Suggestions" />
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => send(s)} className="press">
            <Chip accent="sky">{s}</Chip>
          </button>
        ))}
      </div>
    </div>
  );
}
