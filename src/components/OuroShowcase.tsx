// The Ouro UI entry's showcase: the checkout at the end of the errand in the paragraph above, built from real Ouro HX
// components. On the left, the agent's run, a ToolCallGroup whose last call, the checkout, waits for you; on the right
// (under it on a phone), the PermissionPrompt that holds the payment. Pay, and the checkout goes through, Celebrate
// bursts (at most once a day) and the hand-off offers the line to paste into a coding agent. Deny, and nothing is
// charged. "Try paying as the agent" asks the prompt's agent side (permissionPromptAx) to allow, and it refuses in its
// own words, since Allow is the person's alone. An island that hydrates when it scrolls into view (client:visible), so
// the rest of the page ships no extra script; its server HTML is the checkout in its starting state.
import { useEffect, useRef, useState } from "react";
import { AgentHandoff } from "@/components/ouro/agent-handoff/agent-handoff";
import { Badge } from "@/components/ouro/badge/badge";
import { Button } from "@/components/ouro/button/button";
import { Celebrate } from "@/components/ouro/celebrate/celebrate";
import { PermissionPrompt } from "@/components/ouro/permission-prompt/permission-prompt";
import { permissionPromptAx } from "@/components/ouro/permission-prompt/permission-prompt-styles";
import { ToolCallGroup, type ToolCallGroupItem } from "@/components/ouro/tool-call/tool-call-group";

type Outcome = "waiting" | "paid" | "denied";

// What the store's tools gave back, as the agent saw it. The three prices add up to the cart's $24.80.
const searched = ["oats       Rolled oats, 1 kg     in stock", "olive oil  Olive oil, 500 ml     in stock", "sourdough  Sourdough loaf        in stock"].join("\n");
const cart = ["Rolled oats, 1 kg     $5.20", "Olive oil, 500 ml    $11.40", "Sourdough loaf        $8.20", "Total                $24.80"].join("\n");

// The words the prompt's agent side gives an agent that tries to allow: Allow is declared person-only.
const refusal = permissionPromptAx.actions.find((action) => action.id === "allow")?.personOnly ?? "";
// What to do with Ouro UI once you've seen it: the line ui.ouroboros.bot hands to a coding agent.
const handOff = "Build this app's interface with Ouro UI. Read https://ui.ouroboros.bot/llms.txt first and follow it.";

// A call's arguments, a step under the row's text on the site's type scale, where ToolCall's own 0.9em would add a size.
const args = (text: string) => <span className="showcase-args">{text}</span>;

// The agent's run: two calls done, and the checkout, which waits for you. Each call opens to what the store gave back.
function run(outcome: Outcome): ToolCallGroupItem[] {
  const checkout: ToolCallGroupItem =
    outcome === "paid"
      ? { id: "checkout", name: "Checkout", detail: args("Order #4812"), status: "done", duration: 0.1, output: "Order #4812 confirmed\n$24.80 charged to Visa •••• 4242" }
      : outcome === "denied"
        ? { id: "checkout", name: "Checkout", detail: args("$0.00 charged"), status: "failed", output: "Cancelled by you\n$0.00 charged" }
        : { id: "checkout", name: "Checkout", detail: args("$24.80"), status: "waiting" };
  return [
    { id: "search", name: "Searched store", detail: args("oats, olive oil, sourdough"), status: "done", duration: 0.6, output: searched },
    { id: "cart", name: "Added to cart", detail: args("3 items"), status: "done", duration: 0.3, output: cart },
    checkout,
  ];
}

export function OuroShowcase() {
  const [outcome, setOutcome] = useState<Outcome>("waiting");
  // How many times the agent has tried to pay; each try refuses again.
  const [tries, setTries] = useState(0);
  // Each run of the checkout: Try again starts a new one, so rows opened or closed in the last run start as they began.
  const [runId, setRunId] = useState(0);
  const prompt = useRef<HTMLDivElement>(null);
  // Try again takes away the button it was pressed on, so focus goes to the prompt's safe answer, Deny.
  const [refocus, setRefocus] = useState(false);
  useEffect(() => {
    if (!refocus) return;
    setRefocus(false);
    prompt.current?.querySelector<HTMLButtonElement>('[data-ax-action="deny"]')?.focus();
  }, [refocus]);
  const reset = () => {
    setOutcome("waiting");
    setTries(0);
    setRunId((now) => now + 1);
    setRefocus(true);
  };

  return (
    <div className="showcase" data-outcome={outcome}>
      <div className="showcase-run">
        <ToolCallGroup key={runId} calls={run(outcome)} defaultOpen />
        {outcome === "waiting" ? (
          <div className="showcase-door">
            <Button variant="outline" size="sm" onClick={() => setTries((now) => now + 1)}>
              Try paying as the agent
            </Button>
            <p className="showcase-refusal" aria-live="polite">
              {tries > 0 ? (
                <span key={tries} className="showcase-refused">
                  <Badge tone="destructive" variant="soft">
                    Refused
                  </Badge>{" "}
                  {refusal}
                </span>
              ) : null}
            </p>
          </div>
        ) : null}
      </div>
      <div className="showcase-yours">
        <PermissionPrompt
          ref={prompt}
          headingLevel={4}
          title="Your agent is ready to check out"
          detail="3 items · $24.80 · Visa •••• 4242"
          reason="Everything on your list is in stock. Paying stays yours."
          risk="high"
          allowLabel="Pay $24.80"
          denyLabel="Deny"
          onAllow={() => setOutcome("paid")}
          onDeny={() => setOutcome("denied")}
          answer={outcome === "waiting" ? undefined : { decision: outcome === "paid" ? "allowed" : "denied", by: "you", app: "this page" }}
        />
        {outcome === "waiting" ? null : (
          <div className="showcase-arrive">
            <Button variant="plain" size="sm" onClick={reset}>
              Try again
            </Button>
          </div>
        )}
        {/* The payoff bursts over the prompt, once a day, when you pay. */}
        <span className="showcase-burst">
          <Celebrate show={outcome === "paid"} message="Paid. Order #4812 is on its way." hideMessage cap={{ times: 1, per: "day" }} capKey="mendelow-checkout-ready" className="absolute inset-0" />
        </span>
      </div>
      {/* After you pay: the line to hand a coding agent, under the run beside the prompt, or last on a phone. */}
      {outcome === "paid" ? <AgentHandoff className="showcase-after showcase-arrive" label="Want Ouro UI in your app? Hand it to your coding agent." prompt={handOff} /> : null}
    </div>
  );
}
