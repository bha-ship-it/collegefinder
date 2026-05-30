import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useCompare } from "@/lib/compare-store";
import { Button } from "@/components/ui/button";
import { GraduationCap, GitCompare, Bookmark, LogOut, User } from "lucide-react";

export function Navbar() {
  const { user, signOut } = useAuth();
  const { ids } = useCompare();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <GraduationCap className="h-5 w-5 text-primary" />
          <span>CollegeFinder</span>
        </Link>
        <nav className="hidden gap-5 text-sm text-muted-foreground md:flex">
          <Link to="/colleges" className="hover:text-foreground [&.active]:text-foreground">
            Colleges
          </Link>
          <Link to="/compare" className="hover:text-foreground [&.active]:text-foreground">
            Compare
          </Link>
          {user && (
            <Link to="/saved" className="hover:text-foreground [&.active]:text-foreground">
              Saved
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/compare">
              <GitCompare className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
              {ids.length > 0 && (
                <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                  {ids.length}
                </span>
              )}
            </Link>
          </Button>
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="gap-1.5">
                <Link to="/saved">
                  <Bookmark className="h-4 w-4" />
                  <span className="hidden sm:inline">Saved</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5"
                onClick={async () => {
                  await signOut();
                  router.navigate({ to: "/" });
                }}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/auth">
                <User className="h-4 w-4" /> Sign in
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
