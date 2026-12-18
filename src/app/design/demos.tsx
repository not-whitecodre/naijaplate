"use client";

// Interactive pieces of the component sheet. Sample data only.

import { useState } from "react";
import { AgentAsk } from "@/components/agent-ask";
import { ChoiceButton, ChoiceGrid } from "@/components/ui/choice-button";
import { Button } from "@/components/ui/button";
import { ReadBackList } from "@/components/vendor-flow";
import { DemoUserCard } from "@/components/demo-user-card";
import { demoUsers, intakeReadBack, mockChat } from "@/mocks/fixtures";

export function AskDemo() {
  return <AgentAsk onAsk={mockChat} suggestions={["Why no fruit?", "Swap the egg", "What is missing today?"]} />;
}

export function YesNoDemo() {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <ChoiceGrid>
      <ChoiceButton icon="check" tone="ok" selected={answer === "Yes"} onClick={() => setAnswer("Yes")}>
        Yes
      </ChoiceButton>
      <ChoiceButton icon="x" tone="danger" selected={answer === "No"} onClick={() => setAnswer("No")}>
        No
      </ChoiceButton>
    </ChoiceGrid>
  );
}

export function AreaDemo() {
  const areas = ["Tanke", "Fate", "GRA", "Sango", "Adewole", "Oja-Oba"];
  const [picked, setPicked] = useState<string | null>("Tanke");
  return (
    <ChoiceGrid>
      {areas.map((a) => (
        <ChoiceButton key={a} icon="landmark" tone="primary" selected={picked === a} onClick={() => setPicked(a)}>
          {a}
        </ChoiceButton>
      ))}
    </ChoiceGrid>
  );
}

export function ReadBackDemo() {
  return (
    <div className="flex flex-col gap-4">
      <ReadBackList
        items={intakeReadBack.items}
        onFix={(item) => (
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-control px-2 text-sm font-semibold text-primary hover:bg-primary-tint"
          >
            Fix this line<span className="sr-only">: {item.displayName}</span>
          </button>
        )}
      />
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
        <Button size="lg" icon="check" block>
          Yes, that&apos;s right
        </Button>
        <Button size="lg" variant="secondary" icon="pencil" block>
          Change it
        </Button>
      </div>
    </div>
  );
}

export function SwitcherDemo() {
  const [current, setCurrent] = useState("u1");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.value) setCurrent(submitter.value);
      }}
      className="flex flex-col gap-3"
    >
      {demoUsers.map((u) => (
        <DemoUserCard key={u.userId} user={u} current={current === u.userId} />
      ))}
    </form>
  );
}
