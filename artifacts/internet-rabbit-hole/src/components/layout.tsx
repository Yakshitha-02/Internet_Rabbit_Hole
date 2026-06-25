import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Telescope, Library, Compass } from "lucide-react";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItem = (href: string, Icon: typeof Compass, label: string) => {
    const active = location === href;
    return (
      <Link
        href={href}
        className={[
          "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative",
          active
            ? "bg-primary/10 text-primary border border-primary/20"
            : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent",
        ].join(" ")}
      >
        {active && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
        )}
        <Icon className={`w-4.5 h-4.5 flex-shrink-0 ${active ? "text-primary" : ""}`} />
        <span className="hidden md:block text-sm font-medium">{label}</span>
      </Link>
    );
  };

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-14 md:w-60 flex-shrink-0 flex flex-col z-20 relative"
        style={{
          background: "rgba(4,7,18,0.85)",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Logo */}
        <div className="h-14 flex items-center justify-center md:justify-start md:px-5 border-b"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center flex-shrink-0">
              <Telescope className="w-4 h-4 text-white" />
            </div>
            <span className="hidden md:block font-bold text-base bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent tracking-tight">
              RabbitHole
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 flex flex-col gap-1 px-2 md:px-3">
          {navItem("/", Compass, "Explore")}
          {navItem("/maps", Library, "My Library")}
        </nav>

        {/* Footer hint */}
        <div className="hidden md:block px-4 py-4 border-t" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
          <p className="text-[10px] text-muted-foreground/50 leading-relaxed">
            Powered by Wikipedia.<br />Click any node to dive deeper.
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 relative overflow-hidden">
        {children}
      </main>
    </div>
  );
}
