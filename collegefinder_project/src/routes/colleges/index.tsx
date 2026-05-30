import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { CollegeCard, type CollegeRow } from "@/components/CollegeCard";

const searchSchema = z.object({
  q: z.string().optional(),
  state: z.string().optional(),
  type: z.string().optional(),
  sort: z.enum(["rating", "fees_asc", "fees_desc", "placement"]).optional(),
  maxFees: z.coerce.number().optional(),
});

const PAGE = 12;

export const Route = createFileRoute("/colleges/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Browse Colleges — CollegeFinder" },
      { name: "description", content: "Search and filter colleges by fees, rating, type, and state." },
    ],
  }),
  component: CollegesPage,
});

function CollegesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const [qLocal, setQLocal] = useState(search.q ?? "");
  useEffect(() => setQLocal(search.q ?? ""), [search.q]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? "") !== qLocal) {
        navigate({ search: (s: typeof search) => ({ ...s, q: qLocal || undefined }) });
      }
    }, 300);
    return () => clearTimeout(t);
  }, [qLocal]); // eslint-disable-line

  const { data: facets } = useQuery({
    queryKey: ["facets"],
    queryFn: async () => {
      const { data } = await supabase.from("colleges").select("state,type").limit(1000);
      const states = Array.from(new Set((data ?? []).map((r) => r.state))).sort();
      const types = Array.from(new Set((data ?? []).map((r) => r.type))).sort();
      return { states, types };
    },
  });

  const query = useInfiniteQuery({
    queryKey: ["colleges", search],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = (pageParam as number) * PAGE;
      const to = from + PAGE - 1;
      let req = supabase
        .from("colleges")
        .select("id,slug,name,city,state,type,rating,fees_min,fees_max,image_url,placement_avg", { count: "exact" })
        .range(from, to);

      if (search.q) req = req.or(`name.ilike.%${search.q}%,city.ilike.%${search.q}%,state.ilike.%${search.q}%`);
      if (search.state) req = req.eq("state", search.state);
      if (search.type) req = req.eq("type", search.type);
      if (search.maxFees) req = req.lte("fees_min", search.maxFees);

      switch (search.sort) {
        case "fees_asc":
          req = req.order("fees_min", { ascending: true });
          break;
        case "fees_desc":
          req = req.order("fees_min", { ascending: false });
          break;
        case "placement":
          req = req.order("placement_avg", { ascending: false });
          break;
        default:
          req = req.order("rating", { ascending: false });
      }

      const { data, error, count } = await req;
      if (error) throw error;
      return { rows: (data ?? []) as unknown as CollegeRow[], count: count ?? 0, pageParam };
    },
    getNextPageParam: (last) => {
      const loaded = ((last.pageParam as number) + 1) * PAGE;
      return loaded < last.count ? (last.pageParam as number) + 1 : undefined;
    },
  });

  const rows = useMemo(() => query.data?.pages.flatMap((p) => p.rows) ?? [], [query.data]);
  const total = query.data?.pages[0]?.count ?? 0;

  // Infinite scroll sentinel
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sentinel.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && query.hasNextPage && !query.isFetchingNextPage) {
        query.fetchNextPage();
      }
    });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [query.hasNextPage, query.isFetchingNextPage]); // eslint-disable-line

  const activeFilters =
    !!search.state || !!search.type || !!search.maxFees || (search.sort && search.sort !== "rating");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Browse colleges</h1>
      <p className="text-sm text-muted-foreground">{total.toLocaleString()} results</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="space-y-6 rounded-lg border bg-card p-4 lg:sticky lg:top-20 lg:h-fit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </div>
            {activeFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => navigate({ search: { q: search.q } })}
              >
                <X className="h-3 w-3" /> Clear
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">State</label>
            <Select
              value={search.state ?? "all"}
              onValueChange={(v) =>
                navigate({ search: (s: typeof search) => ({ ...s, state: v === "all" ? undefined : v }) })
              }
            >
              <SelectTrigger><SelectValue placeholder="All states" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All states</SelectItem>
                {facets?.states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Type</label>
            <div className="space-y-1.5">
              {(facets?.types ?? []).map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={search.type === t}
                    onCheckedChange={(c) =>
                      navigate({ search: (s: typeof search) => ({ ...s, type: c ? t : undefined }) })
                    }
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-medium text-muted-foreground">
              Max fees: ₹{((search.maxFees ?? 500000) / 1000).toFixed(0)}k
            </label>
            <Slider
              value={[search.maxFees ?? 500000]}
              max={500000}
              min={20000}
              step={10000}
              onValueChange={(v) => navigate({ search: (s: typeof search) => ({ ...s, maxFees: v[0] }) })}
            />
          </div>
        </aside>

        {/* Results */}
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={qLocal}
                onChange={(e) => setQLocal(e.target.value)}
                placeholder="Search colleges, cities…"
                className="pl-10"
              />
            </div>
            <Select
              value={search.sort ?? "rating"}
              onValueChange={(v) => navigate({ search: (s: typeof search) => ({ ...s, sort: v as never }) })}
            >
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="rating">Top rated</SelectItem>
                <SelectItem value="fees_asc">Fees: low to high</SelectItem>
                <SelectItem value="fees_desc">Fees: high to low</SelectItem>
                <SelectItem value="placement">Best placements</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Active chips */}
          {activeFilters && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {search.state && <Chip label={search.state} onRemove={() => navigate({ search: (s: typeof search) => ({ ...s, state: undefined }) })} />}
              {search.type && <Chip label={search.type} onRemove={() => navigate({ search: (s: typeof search) => ({ ...s, type: undefined }) })} />}
              {search.maxFees && (
                <Chip
                  label={`≤ ₹${(search.maxFees / 1000).toFixed(0)}k`}
                  onRemove={() => navigate({ search: (s: typeof search) => ({ ...s, maxFees: undefined }) })}
                />
              )}
            </div>
          )}

          {query.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-72 w-full rounded-lg" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
              No colleges match your filters.{" "}
              <Link to="/colleges" className="text-primary underline">Reset</Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((c) => <CollegeCard key={c.id} college={c} />)}
              </div>
              <div ref={sentinel} className="py-8 text-center text-sm text-muted-foreground">
                {query.isFetchingNextPage
                  ? "Loading more…"
                  : query.hasNextPage
                  ? "Scroll for more"
                  : `Showing all ${rows.length} of ${total}`}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge variant="secondary" className="gap-1 pr-1">
      {label}
      <button onClick={onRemove} className="rounded-full p-0.5 hover:bg-background">
        <X className="h-3 w-3" />
      </button>
    </Badge>
  );
}
