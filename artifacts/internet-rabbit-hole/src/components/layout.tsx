import { ReactNode } from "react";
import { Link } from "wouter";
import { Telescope, Library, Settings, Compass } from "lucide-react";
import { Button } from "./ui/button";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-16 md:w-64 flex-shrink-0 border-r border-white/10 glass flex flex-col z-20 transition-all">
        <div className="h-16 flex items-center justify-center md:justify-start md:px-6 border-b border-white/10">
          <Telescope className="w-6 h-6 text-primary glow-cyan" />
          <span className="ml-3 font-semibold text-lg hidden md:block tracking-wide">RabbitHole</span>
        </div>
        
        <nav className="flex-1 py-6 flex flex-col gap-2 px-2 md:px-4">
          <Link href="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/5 transition-colors text-muted-foreground hover:text-foreground">
            <Compass className="w-5 h-5" />
            <span className="hidden md:block">Explore</span>
          </Link>
          <Link href="/maps" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/5 transition-colors text-muted-foreground hover:text-foreground">
            <Library className="w-5 h-5" />
            <span className="hidden md:block">My Library</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden">
        {children}
      </main>
    </div>
  );
}
