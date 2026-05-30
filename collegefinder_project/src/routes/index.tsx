import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Compass, GitCompare, Bookmark, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { CollegeCard, type CollegeRow } from "@/components/CollegeCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CollegeFinder — Discover, compare, and choose your college" },
      {
        name: "description",
        content:
          "Search 1000s of colleges by fees, rating, and location. Compare side-by-side and save your favorites.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [q, setQ] = useState("");

  const { data: featured = [] } = useQuery({
    queryKey: ["featured-colleges"],
    queryFn: async (): Promise<CollegeRow[]> => {
      const { data, error } = await supabase
        .from("colleges")
        .select("id,slug,name,city,state,type,rating,fees_min,fees_max,image_url,placement_avg")
        .order("rating", { ascending: false })
        .limit(8);
      if (error) throw error;
      return (data ?? []) as unknown as CollegeRow[];
    },
  });

  return (
    <div>
      {/* Hero */}
      <section className="border-b bg-gradient-to-b from-secondary/40 to-background">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center md:py-24">
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
            Find the right college, with clarity.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            Search and compare colleges by fees, ratings, placements and location. Save shortlists,
            read student reviews, and make the call with confidence.
          </p>

          <form
            className="mx-auto mt-8 flex max-w-2xl gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              window.location.href = `/colleges?q=${encodeURIComponent(q)}`;
            }}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name, city, or state…"
                className="h-12 pl-10 text-base"
              />
            </div>
            <Button type="submit" size="lg" className="h-12 px-6">
              Search
            </Button>
          </form>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Compass, title: "Smart search", desc: "Filter by fees, rating, type, state" },
              { icon: GitCompare, title: "Side-by-side compare", desc: "Up to 3 colleges at a glance" },
              { icon: Bookmark, title: "Save & shortlist", desc: "Build your shortlist with one click" },
            ].map((f) => (
              <div key={f.title} className="rounded-lg border bg-card p-4 text-left">
                <f.icon className="h-5 w-5 text-primary" />
                <div className="mt-2 font-medium">{f.title}</div>
                <div className="text-sm text-muted-foreground">{f.desc}</div>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t pt-6 text-center">
            {[
              { n: "130+", l: "Colleges" },
              { n: "36", l: "States & UTs" },
              { n: "100%", l: "Free to use" },
            ].map((s) => (
              <div key={s.l}>
                <div className="text-2xl font-semibold text-foreground">{s.n}</div>
                <div className="text-xs text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Top rated colleges</h2>
            <p className="text-sm text-muted-foreground">Hand-picked across India</p>
          </div>
          <Button asChild variant="ghost" className="gap-1">
            <Link to="/colleges">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((c) => (
            <CollegeCard key={c.id} college={c} />
          ))}
        </div>
      </section>
    </div>
  );
}
