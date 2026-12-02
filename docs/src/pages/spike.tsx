import Link from "fumadocs-core/link";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";

const primaryBtn = "inline-block rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground";
const ghostBtn = "inline-block rounded-lg border bg-fd-background/60 px-5 py-2.5 text-sm font-medium backdrop-blur";

function IdeeNaarProduct() {
  const outputs = ["Library", "App", "Developer Tool"];
  return (
    <div className="aurora relative isolate overflow-hidden border-y">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Van idee naar product</h1>
        <p className="mx-auto mt-4 max-w-md text-fd-muted-foreground">
          Eén installatie. Een orchestrator-agent kiest de juiste bouwstenen.
        </p>
        <div className="mt-6 inline-block rounded-full border bg-fd-card px-4 py-2 text-sm">
          “Dashboard voor instroomprognose”
          <span className="spike-caret ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 bg-fd-primary" />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <span className="spike-pulse rounded-lg bg-fd-primary px-3 py-1.5 text-xs font-semibold text-fd-primary-foreground">
            orchestrator
          </span>
          <span className="text-fd-muted-foreground">→</span>
          {outputs.map((o) => (
            <span
              key={o}
              className={`rounded-lg border bg-fd-card px-3 py-1.5 text-xs font-semibold ${o === "App" ? "spike-pick border-fd-primary" : "opacity-60"}`}
            >
              {o}
            </span>
          ))}
        </div>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/framework/quickstart" className={primaryBtn}>
            Quickstart
          </Link>
          <Link href="/framework" className={ghostBtn}>
            Hoe het werkt
          </Link>
        </div>
      </div>
    </div>
  );
}

function AgentSessie() {
  const lines = [
    "> ik wil een dashboard voor instroomprognose",
    "✓ orchestrator: product is een App",
    "✓ skill: ontwerp · mcp: data · hook: tests",
    "✓ klaar om te bouwen",
  ];
  const delays = ["0s", "0.8s", "2s", "3s"];
  return (
    <div className="border-y bg-fd-muted/40">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Beschrijf je idee. De rest doet CEDA OS.</h1>
        <div className="mx-auto mt-8 max-w-md rounded-xl bg-fd-foreground p-4 text-left font-mono text-xs leading-7 text-fd-background">
          <div className="mb-2 flex gap-1.5">
            <span className="size-2 rounded-full bg-fd-background/30" />
            <span className="size-2 rounded-full bg-fd-background/30" />
            <span className="size-2 rounded-full bg-fd-background/30" />
          </div>
          {lines.map((line, i) => (
            <div key={line} className="spike-line" style={{ animationDelay: delays[i] }}>
              {line}
            </div>
          ))}
        </div>
        <div className="mt-8">
          <Link href="/framework/quickstart" className={primaryBtn}>
            Quickstart
          </Link>
        </div>
      </div>
    </div>
  );
}

function Typografie() {
  return (
    <div className="border-y">
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tighter sm:text-7xl">
          Van idee
          <br />
          naar product.
        </h1>
        <div className="mx-auto mt-5 flex h-1.5 w-28 overflow-hidden rounded-full">
          <i className="flex-1 bg-[#3D68EC]" />
          <i className="flex-1 bg-[#DD784B]" />
          <i className="flex-1 bg-[#00AF81]" />
        </div>
        <p className="mt-5 text-fd-muted-foreground">CEDA OS: één installatie, één orchestrator.</p>
        <div className="mt-8">
          <Link href="/framework/quickstart" className={primaryBtn}>
            Quickstart
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="py-8">
      <Tabs items={["1. Idee naar product", "2. Agent-sessie", "3. Typografie"]} className="mx-auto max-w-5xl px-4">
        <Tab value="1. Idee naar product">
          <IdeeNaarProduct />
        </Tab>
        <Tab value="2. Agent-sessie">
          <AgentSessie />
        </Tab>
        <Tab value="3. Typografie">
          <Typografie />
        </Tab>
      </Tabs>
    </main>
  );
}
