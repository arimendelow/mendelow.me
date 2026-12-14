// "Live on this page", the Ouro UI entry's showcase: real Ouro HX controls that change this very page around the person
// reading it (its palette, day or night, and how bouncy Ouro is), beside a little stage where Ouro leaps to wherever you
// tap, and can be grabbed, dragged and flung, on Ouro UI's own spring() and useDrag(). "Surprise me" picks a fresh look
// and mood, launches Ouro and bursts Celebrate's confetti; Reset puts the page back as the person found it; "Copy for
// your agent" opens the line to hand a coding agent. The palette is the same choice as the footer's ThemePicker and the
// night switch the same as the navbar's ColorSchemeToggle, so all three stay in step. An island that hydrates when it
// scrolls into view (client:visible); its server HTML is the controls in their starting state and Ouro at rest in the
// middle of his stage.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import { AgentHandoff } from "@/components/ouro/agent-handoff/agent-handoff";
import { Button } from "@/components/ouro/button/button";
import { Celebrate } from "@/components/ouro/celebrate/celebrate";
import { SegmentedControl } from "@/components/ouro/segmented-control/segmented-control";
import { Slider } from "@/components/ouro/slider/slider";
import { Switch } from "@/components/ouro/switch/switch";
import { ColorSchemeProvider, useColorScheme, type ColorScheme } from "@/lib/ouro/color-scheme";
import { project, rubberband, spring, type SpringHandle } from "@/lib/ouro/spring";
import { useThemePreset } from "@/lib/ouro/theme-preset";
import { useDrag } from "@/lib/ouro/use-drag";
import { useOuro } from "@/lib/ouro/use-ouro";
import { useReducedMotion } from "@/lib/ouro/use-reduced-motion";
import { presetNames, schemeKey } from "@/site";

type Mood = "light" | "dark";

// Five looks in one row of a phone: the site's own look, Ouroboros, is "Ouro" here, after the serpent on the stage
// whose greens it wears, since "Ouroboros" would push the row past a 390px screen. The line under the stage names it in full.
const looks = [
  { value: "ouroboros", label: "Ouro" },
  { value: "pearl", label: "Pearl" },
  { value: "abyss", label: "Abyss" },
  { value: "brass", label: "Brass" },
  { value: "coral", label: "Coral" },
];

// What each look is, by day and by night, in a line under the stage.
const lines: Record<string, Record<Mood, string>> = {
  ouroboros: { light: "Ouroboros: warm paper and deep green.", dark: "Ouroboros by night: a serpent's glow." },
  pearl: { light: "Pearl: clean white and one clear blue.", dark: "Pearl by night: moonlit glass." },
  abyss: { light: "Abyss: pale aqua, like light underwater.", dark: "Abyss by night: a cyan glow." },
  brass: { light: "Brass: ivory, walnut, a warm desk lamp.", dark: "Brass by night: walnut and lamplight." },
  coral: { light: "Coral: warm sand, kelp, and coral.", dark: "Coral by night: dark kelp, warm embers." },
};

const hello = "Tap anywhere, or grab Ouro and fling him.";
const feelLine = (bounce: number) =>
  bounce < 20 ? "Calm: Ouro glides and lands softly." : bounce < 60 ? "Lively: a little spring in his step." : "Bouncy: boing, boing, boing!";

// "Surprise me" walks these in turn, skipping any that would keep the look or the mood the page already has.
const surprises: readonly { preset: string; mood: Mood; bounce: number }[] = [
  { preset: "coral", mood: "dark", bounce: 85 },
  { preset: "pearl", mood: "light", bounce: 60 },
  { preset: "abyss", mood: "dark", bounce: 100 },
  { preset: "brass", mood: "light", bounce: 45 },
  { preset: "ouroboros", mood: "dark", bounce: 75 },
  { preset: "coral", mood: "light", bounce: 95 },
  { preset: "abyss", mood: "light", bounce: 30 },
  { preset: "pearl", mood: "dark", bounce: 70 },
  { preset: "brass", mood: "dark", bounce: 90 },
];

// What to do with Ouro UI once you've played with it: the line ui.ouroboros.bot hands to a coding agent.
const handOff = "Build this app's interface with Ouro UI. Read https://ui.ouroboros.bot/llms.txt first and follow it.";

// Ouro is 56px square; he keeps this far inside the stage's edges.
const SIZE = 56;
const EDGE = 6;

// The spring Ouro rides, from the Bounciness slider: 0 is critically damped (no overshoot) and unhurried, 100 is
// springy and quick.
const feel = (bounce: number) => {
  const b = Math.min(Math.max(bounce, 0), 100) / 100;
  return { damping: 1 - 0.68 * b, response: 0.5 - 0.14 * b };
};

const clamp = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit);
// Past an edge he follows the finger less and less, as a scroll view does.
const resist = (value: number, limit: number) => (Math.abs(value) <= limit ? value : Math.sign(value) * limit + rubberband(value - Math.sign(value) * limit, SIZE));

// A soft marimba note, by Web Audio: a sine with a quick fourth partial, gone in under a second. The C major pentatonic,
// so any notes played together sound right.
const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
// Silent for a browser driven by automation, such as the site's checks.
let audio: AudioContext | undefined;
function play(notes: readonly number[], spacing = 0, level = 0.07) {
  if (typeof window === "undefined" || navigator.webdriver) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const now = audio.currentTime;
    notes.forEach((frequency, index) => {
      const at = now + index * spacing;
      for (const [multiple, gain, decay] of [
        [1, level, 0.9],
        [3.93, level * 0.22, 0.18],
      ] as const) {
        const tone = audio!.createOscillator();
        const envelope = audio!.createGain();
        tone.type = "sine";
        tone.frequency.value = frequency * multiple;
        envelope.gain.setValueAtTime(0.0001, at);
        envelope.gain.exponentialRampToValueAtTime(gain, at + 0.006);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
        tone.connect(envelope).connect(audio!.destination);
        tone.start(at);
        tone.stop(at + decay + 0.05);
      }
    });
  } catch {
    // No Web Audio: Ouro plays silently.
  }
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export function OuroShowcase() {
  return (
    <ColorSchemeProvider storageKey={schemeKey}>
      <Playground />
    </ColorSchemeProvider>
  );
}

function Playground() {
  const { preset, setPreset } = useThemePreset(presetNames, { defaultPreset: "ouroboros" });
  const { scheme, resolved, setScheme } = useColorScheme();
  const [bounce, setBounce] = useState(35);
  const [note, setNote] = useState(hello);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [party, setParty] = useState(false);
  const [handing, setHanding] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const reduced = useReducedMotion();
  const quiet = useOuro().quiet === true;
  const handoffId = useId();
  const hintId = useId();

  useEffect(() => setHydrated(true), []);

  // How the person found the page, kept at their first change so Reset can put it back.
  const [original, setOriginal] = useState<{ preset: string; scheme: ColorScheme; bounce: number } | null>(null);
  const keepOriginal = () => setOriginal((now) => now ?? { preset, scheme, bounce });
  const changed = original !== null && (original.preset !== preset || original.scheme !== scheme || original.bounce !== bounce);

  const stage = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const surpriseButton = useRef<HTMLButtonElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  // Where Ouro is: x and y on the stage's floor from its middle, z how high he is off it, and how fast he moves across.
  const at = useRef({ x: 0, y: 0, z: 0, vx: 0, lean: 0, held: false });
  const springs = useRef<{ x?: SpringHandle; y?: SpringHandle; z?: SpringHandle }>({});
  // Each new spring on an axis takes the next number, so a spring that has been replaced writes nothing more.
  const generation = useRef({ x: 0, y: 0 });
  // Where Ouro was when the drag began.
  const grab = useRef({ x: 0, y: 0 });
  const live = useRef({ bounce, reduced, quiet });
  useLayoutEffect(() => {
    live.current = { bounce, reduced, quiet };
  });
  const surprise = useRef(0);
  const ripple = useRef(0);
  // Quiet under reduced motion, and under OuroProvider's quiet, for people who want less.
  const chime = (notes: readonly number[], spacing?: number, level?: number) => {
    if (!live.current.reduced && !live.current.quiet) play(notes, spacing, level);
  };
  // The stage's size, kept by a ResizeObserver, so a frame of motion reads no layout.
  const room = useRef({ width: 0, height: 0 });

  // How far Ouro may go from the middle of the stage, each way, and how high he may hop from a place on its floor
  // without his head leaving the stage.
  const limits = () => {
    const { width, height } = room.current;
    return { x: Math.max(width / 2 - SIZE / 2 - EDGE, 0), y: Math.max(height / 2 - SIZE / 2 - EDGE, 0), h: height };
  };
  const headroom = (y: number) => Math.max(y + room.current.height / 2 - SIZE / 2 - 2, 0);

  const draw = () => {
    const { x, y, z, vx, lean, held } = at.current;
    const lift = Math.min(Math.abs(z), headroom(y));
    const tilt = live.current.reduced ? 0 : held ? lean : clamp(vx * 14, 22);
    if (sprite.current) sprite.current.style.transform = `translate3d(${x}px, ${y - lift}px, 0) rotate(${tilt}deg)`;
    if (shadow.current) {
      shadow.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 - Math.min(lift / 90, 0.55)})`;
      shadow.current.style.opacity = String(1 - Math.min(lift / 110, 0.6));
    }
  };

  // Sends Ouro along one axis on Ouro's spring, keeping the speed he already has, and bounces him off the stage's walls.
  const go = (axis: "x" | "y", to: number, push?: number) => {
    const limit = limits()[axis];
    const target = clamp(to, limit);
    const was = springs.current[axis]?.stop();
    const from = was?.value ?? at.current[axis];
    // With reduced motion he glides there, calmly: no flick's speed, no overshoot, nothing to bounce off.
    const calm = live.current.reduced;
    const velocity = calm ? 0 : (push ?? was?.velocity ?? 0);
    const { damping, response } = calm ? { damping: 1, response: 0.45 } : feel(live.current.bounce);
    const turn = ++generation.current[axis];
    let handle: SpringHandle | undefined;
    handle = spring({
      from,
      to: target,
      velocity,
      damping,
      response,
      reduced: false,
      element: axis === "x" ? sprite.current : undefined,
      onUpdate: (value, speed) => {
        if (generation.current[axis] !== turn) return;
        if (Math.abs(value) > limit + 0.5 && Math.sign(value) === Math.sign(speed)) {
          // He hit the wall: he comes off it with a little less than the speed he hit it at.
          handle?.stop();
          springs.current[axis] = undefined;
          at.current[axis] = Math.sign(value) * limit;
          if (Math.abs(speed) > 0.4) chime([scale[axis === "x" ? 0 : 1]!], 0, 0.035);
          go(axis, target, -speed * 0.55);
          return;
        }
        at.current[axis] = value;
        if (axis === "x") at.current.vx = speed;
        draw();
      },
    });
    if (generation.current[axis] === turn) springs.current[axis] = handle;
  };

  // A hop: Ouro leaves the floor at this height, on the same spring, so a bouncier spring lands him in bounces. No
  // higher than the room over him where he leaves and where he lands.
  const hop = (height: number, landing = at.current.y) => {
    if (live.current.reduced) {
      if (at.current.z !== 0) {
        at.current.z = 0;
        draw();
      }
      return;
    }
    const peak = Math.max(Math.min(height, headroom(Math.min(at.current.y, landing))), 4);
    springs.current.z?.stop();
    const { damping, response } = feel(live.current.bounce);
    const slow = response * 1.5;
    springs.current.z = spring({
      from: Math.abs(at.current.z),
      to: 0,
      velocity: (peak * ((2 * Math.PI) / slow) * Math.E) / 1000,
      damping,
      response: slow,
      reduced: false,
      onUpdate: (value) => {
        at.current.z = value;
        draw();
      },
    });
  };

  const leap = (x: number, y: number, height?: number) => {
    const distance = Math.hypot(x - at.current.x, y - at.current.y);
    const landing = clamp(y, limits().y);
    hop(height ?? Math.min(Math.max(distance * 0.3, 14), 48), landing);
    go("x", x);
    go("y", y);
  };

  // A stage that changes size keeps Ouro on it.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      room.current = { width: element.clientWidth, height: element.clientHeight };
    };
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      const limit = limits();
      if (Math.abs(at.current.x) <= limit.x && Math.abs(at.current.y) <= limit.y) return;
      go("x", at.current.x);
      go("y", at.current.y);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      for (const run of Object.values(springs.current)) run?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Left is low and right is high, so tapping across the stage plays a scale.
  const pitch = (x: number) => {
    const { x: limit } = limits();
    const step = Math.round(((clamp(x, limit) + limit) / Math.max(limit * 2, 1)) * (scale.length - 1));
    return scale[step] ?? scale[0]!;
  };

  // Tap anywhere on the stage and Ouro leaps there; tap again while he's in the air and he turns mid-flight.
  const tap = (event: ReactMouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const flying = springs.current.x?.running || springs.current.y?.running;
    if (!live.current.reduced) {
      const id = ++ripple.current;
      setRipples((now) => [...now.slice(-2), { id, x: event.clientX - box.left, y: event.clientY - box.top }]);
    }
    chime([pitch(x)]);
    leap(x, y);
    setNote(flying ? "Caught mid-flight: he keeps his momentum." : "Real spring physics, wherever you tap.");
  };

  const { ref: dragRef, ...dragHandlers } = useDrag({
    axis: "x",
    crossAxis: "follow",
    threshold: 4,
    // Grab him mid-air and he stops in your hand.
    onPress: () => {
      for (const run of Object.values(springs.current)) run?.stop();
      springs.current = {};
      at.current.vx = 0;
      draw();
    },
    onPressEnd: () => {
      chime([scale[4]!, scale[6]!], 0.07);
      hop(30);
      setNote("Boing! Ouro likes that.");
    },
    onStart: () => {
      const start = { x: at.current.x, y: at.current.y };
      grab.current = start;
      at.current.held = true;
      if (!live.current.reduced) at.current.z = 10;
      sprite.current?.setAttribute("data-held", "");
      setNote("Got him! Now let go with a flick.");
    },
    onMove: ({ delta, crossDelta, velocity }) => {
      const limit = limits();
      at.current.x = resist(grab.current.x + delta, limit.x);
      at.current.y = resist(grab.current.y + crossDelta, limit.y);
      at.current.lean = clamp(velocity * 18, 30);
      draw();
    },
    onEnd: (state) => {
      let { velocity, crossVelocity } = state;
      at.current.held = false;
      at.current.vx = velocity;
      sprite.current?.removeAttribute("data-held");
      // Let go past an edge, he comes back in: a flick further out is dropped.
      const limit = limits();
      const out = (value: number, push: number, edge: number) => Math.abs(value) > edge && Math.sign(push) === Math.sign(value);
      if (out(at.current.x, velocity, limit.x)) velocity = 0;
      if (out(at.current.y, crossVelocity, limit.y)) crossVelocity = 0;
      const speed = Math.hypot(velocity, crossVelocity);
      if (state.cancelled || speed < 0.15) {
        go("x", at.current.x, 0);
        go("y", at.current.y, 0);
        hop(6);
        setNote("Set down gently.");
        return;
      }
      // Where the flick would carry him, as a scroll coasts; past a wall he comes back off it.
      const land = (value: number, push: number, edge: number) => {
        const far = project(value, push, 0.99);
        return Math.abs(far) > edge ? Math.sign(far) * (edge - Math.min(Math.abs(far) - edge, edge) * 0.5) : far;
      };
      const to = { x: land(at.current.x, velocity, limit.x), y: land(at.current.y, crossVelocity, limit.y) };
      hop(Math.min(speed * 22, 44), to.y);
      go("x", to.x, velocity);
      go("y", to.y, crossVelocity);
      chime([pitch(at.current.x), scale[Math.min(Math.round(speed * 2) + 3, scale.length - 1)]!], 0.08);
      setNote(speed > 2 ? "Wheee! That was a big one." : "Whee! He flies on your flick.");
    },
  });

  const spriteRef = useCallback(
    (element: HTMLDivElement | null) => {
      sprite.current = element;
      return dragRef(element);
    },
    [dragRef],
  );

  // From the keyboard: Space or Enter makes him hop, and the arrow keys hop him around.
  const key = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = 48;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      chime([scale[4]!, scale[6]!], 0.07);
      hop(30);
      setNote("Boing! Ouro likes that.");
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const x = at.current.x + move[0];
    const y = at.current.y + move[1];
    chime([pitch(x)]);
    leap(x, y, 20);
    setNote("Hop, hop. The arrow keys move him too.");
  };

  const choose = (next: string) => {
    keepOriginal();
    setPreset(next);
    setNote(lines[next]?.[resolved] ?? hello);
    chime([scale[looks.findIndex((look) => look.value === next) + 2] ?? scale[2]!]);
  };
  const night = (on: boolean) => {
    keepOriginal();
    setScheme(on ? "dark" : "light");
    setNote(lines[preset]?.[on ? "dark" : "light"] ?? hello);
    chime(on ? [scale[4]!, scale[2]!] : [scale[2]!, scale[4]!], 0.09);
  };
  const springy = (value: number) => {
    keepOriginal();
    live.current.bounce = value;
    setBounce(value);
    setNote(feelLine(value));
  };

  const surpriseMe = () => {
    keepOriginal();
    let pick = surprises[surprise.current % surprises.length]!;
    for (let tries = 0; tries < surprises.length && (pick.preset === preset || pick.mood === resolved); tries++) {
      surprise.current += 1;
      pick = surprises[surprise.current % surprises.length]!;
    }
    surprise.current += 1;
    setPreset(pick.preset);
    setScheme(pick.mood);
    setBounce(pick.bounce);
    live.current.bounce = pick.bounce;
    setNote(lines[pick.preset]![pick.mood]);
    // Across the stage in a big arc, to the side he isn't on.
    const limit = limits();
    const side = at.current.x > 0 ? -1 : 1;
    leap(side * limit.x * (0.55 + Math.random() * 0.45), (Math.random() * 2 - 1) * limit.y, 52);
    chime([scale[2]!, scale[4]!, scale[7]!], 0.09);
    // A fresh burst each time: Celebrate bursts as show turns true.
    setParty(false);
    requestAnimationFrame(() => setParty(true));
  };
  useEffect(() => {
    if (!party) return;
    const done = setTimeout(() => setParty(false), 1600);
    return () => clearTimeout(done);
  }, [party]);

  const reset = () => {
    if (!original) return;
    if (document.activeElement === resetButton.current) surpriseButton.current?.focus();
    setPreset(original.preset);
    setScheme(original.scheme);
    setBounce(original.bounce);
    live.current.bounce = original.bounce;
    setOriginal(null);
    leap(0, 0, 24);
    setNote("Back to how you found it.");
  };

  return (
    <div className="showcase">
      <div className="showcase-controls">
        <SegmentedControl label="Palette" items={looks} value={preset} onValueChange={choose} />
        <Switch label="Night mode" checked={resolved === "dark"} onCheckedChange={night} />
        <Slider
          label="Bounciness"
          min={0}
          max={100}
          value={bounce}
          onValueChange={springy}
          // Let go and Ouro hops once on the new spring, so you feel what you set.
          onValueCommitted={(value) => {
            live.current.bounce = value;
            hop(28);
          }}
          showValue
          format={{ style: "unit", unit: "percent" }}
        />
      </div>
      <div className="showcase-play">
        <div className="ouro-stage rounded-ouro-lg" ref={stage} onClick={tap}>
          {ripples.map((ring) => (
            <span
              key={ring.id}
              aria-hidden="true"
              className="ouro-ripple rounded-full"
              style={{ left: ring.x, top: ring.y }}
              onAnimationEnd={() => setRipples((now) => now.filter((other) => other.id !== ring.id))}
            />
          ))}
          <span ref={shadow} aria-hidden="true" className="ouro-shadow rounded-full" />
          {/* A toy you grab and fling, not a command: no Ouro HX control draws one. Only interactive after hydration
              so no-script readers never tab onto a dead control; keeps Space/arrow keyboard play and a focus ring. */}
          <div
            {...dragHandlers}
            ref={spriteRef}
            {...(hydrated ? { role: "button", tabIndex: 0, "aria-label": "Ouro", "aria-describedby": hintId } : {})}
            className="ouro-sprite rounded-ouro-md"
            onKeyDown={key}
            onClick={(event) => event.stopPropagation()}
          >
            <img src="/assets/ouro-render-128.webp" srcSet="/assets/ouro-render-128.webp 1x, /assets/ouro-render-256.webp 2x" width={SIZE} height={SIZE} alt="" draggable={false} loading="lazy" decoding="async" />
          </div>
          {hydrated ? (
            <span id={hintId} className="sr-only">
              Press Space to make him hop, or the arrow keys to move him.
            </span>
          ) : null}
          <span className="showcase-burst">
            <Celebrate show={party} message="Surprise!" hideMessage className="absolute inset-0" />
          </span>
        </div>
        <p className="showcase-note" aria-live="polite">
          {note}
        </p>
        <div className="showcase-actions">
          <Button ref={surpriseButton} size="sm" onClick={surpriseMe}>
            Surprise me
          </Button>
          <Button variant="plain" size="sm" aria-expanded={handing} aria-controls={handoffId} onClick={() => setHanding((now) => !now)}>
            Copy for your agent
          </Button>
          {changed ? (
            <Button ref={resetButton} variant="plain" size="sm" onClick={reset}>
              Reset
            </Button>
          ) : null}
        </div>
      </div>
      <div id={handoffId} className="showcase-after">
        {handing ? <AgentHandoff className="showcase-arrive" label="Want Ouro UI in your app? Hand this to your coding agent." prompt={handOff} /> : null}
      </div>
    </div>
  );
}
