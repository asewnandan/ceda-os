import { BrainCircuitIcon, LibraryIcon, LightbulbIcon, MonitorIcon, TerminalIcon } from "lucide-react";

const outputs = [
  { icon: LibraryIcon, color: "text-[#3D68EC]", title: "Library", sub: "Los te gebruiken, ook in de CLI" },
  { icon: MonitorIcon, color: "text-[#DD784B]", title: "App", sub: "Web of desktop" },
  { icon: TerminalIcon, color: "text-[#00AF81]", title: "Developer Tool", sub: "Voor je team" },
];

function Connector() {
  return <div className="flow-conn mx-auto h-8 w-0.5 shrink-0 md:h-0.5 md:w-10" />;
}

export function IdeaFlow() {
  return (
    <div className="not-prose my-8 flex flex-col items-stretch md:flex-row md:items-center">
      <div className="flex items-center gap-3 rounded-xl border bg-fd-card p-4 md:w-48">
        <LightbulbIcon className="size-5 shrink-0 text-fd-muted-foreground" />
        <div>
          <p className="text-sm font-semibold">Idee</p>
          <p className="text-xs text-fd-muted-foreground">In gewone woorden</p>
        </div>
      </div>

      <Connector />

      <div className="flex-1 overflow-hidden rounded-2xl border-2 border-fd-foreground/15 bg-fd-card">
        <div className="flex items-center gap-1.5 border-b border-fd-foreground/15 bg-fd-muted px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-fd-muted-foreground/40" />
          <span className="size-2.5 rounded-full bg-fd-muted-foreground/40" />
          <span className="size-2.5 rounded-full bg-fd-muted-foreground/40" />
          <span className="ml-3 text-sm font-semibold">IDE</span>
          <span className="text-xs text-fd-muted-foreground">Orca aanbevolen</span>
        </div>
        <div className="p-4">
          <div className="flow-glow flex items-center gap-3 rounded-xl border border-fd-primary bg-fd-accent p-4">
            <BrainCircuitIcon className="size-5 shrink-0 text-fd-primary" />
            <div>
              <p className="text-sm font-semibold">CEDA OS</p>
              <p className="text-xs text-fd-muted-foreground">Eén installatie. De orchestrator doet de rest.</p>
            </div>
          </div>
        </div>
      </div>

      <Connector />

      <div className="flex flex-col gap-2 md:w-60">
        {outputs.map(({ icon: Icon, color, title, sub }) => (
          <div key={title} className="flex items-center gap-3 rounded-xl border bg-fd-card p-3">
            <Icon className={`size-5 shrink-0 ${color}`} />
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-fd-muted-foreground">{sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
