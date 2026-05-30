import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Trash2, Plus, Star, BookmarkPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useCompare } from "@/lib/compare-store";
import { useAuth } from "@/lib/auth";
import { feesRange, inr } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [{ title: "Compare colleges — CollegeFinder" }],
  }),
  component: ComparePage,
});

const FIELDS: { key: string; label: string; render: (c: any) => React.ReactNode }[] = [
  { key: "type", label: "Type", render: (c) => c.type },
  { key: "location", label: "Location", render: (c) => `${c.city}, ${c.state}` },
  { key: "established", label: "Established", render: (c) => c.established ?? "—" },
  { key: "accreditation", label: "Accreditation", render: (c) => c.accreditation ?? "—" },
  {
    key: "rating",
    label: "Rating",
    render: (c) => (
      <span className="inline-flex items-center gap-1">
        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
        {Number(c.rating).toFixed(1)}
      </span>
    ),
  },
  { key: "fees", label: "Fees", render: (c) => feesRange(c.fees_min, c.fees_max) },
  { key: "placement_avg", label: "Avg. placement", render: (c) => inr(c.placement_avg) },
  { key: "placement_highest", label: "Highest placement", render: (c) => inr(c.placement_highest) },
  { key: "placement_rate", label: "Placement rate", render: (c) => `${c.placement_rate}%` },
];

function ComparePage() {
  const { ids, remove, clear } = useCompare();
  const { user } = useAuth();

  const { data: colleges = [] } = useQuery({
    queryKey: ["compare", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from("colleges").select("*").in("id", ids);
      // preserve order
      return ids.map((id) => data?.find((c) => c.id === id)).filter(Boolean) as any[];
    },
  });

  const saveComparison = async () => {
    if (!user) {
      toast.info("Sign in to save comparisons");
      return;
    }
    const title = colleges.map((c) => c.name.split(" ").slice(0, 2).join(" ")).join(" vs ");
    const { error } = await supabase.from("saved_comparisons").insert({
      user_id: user.id,
      title,
      college_ids: ids,
    });
    if (error) toast.error(error.message);
    else toast.success("Comparison saved");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Compare colleges</h1>
          <p className="text-sm text-muted-foreground">Pick up to 3 colleges to compare side by side.</p>
        </div>
        {ids.length > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={clear}>Clear all</Button>
            <Button onClick={saveComparison} className="gap-1.5">
              <BookmarkPlus className="h-4 w-4" /> Save comparison
            </Button>
          </div>
        )}
      </div>

      {ids.length === 0 ? (
        <Card className="mt-8 flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-muted-foreground">No colleges in comparison yet.</p>
          <Button asChild>
            <Link to="/colleges">Browse colleges</Link>
          </Button>
        </Card>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Header row */}
            <div className="grid border-b" style={{ gridTemplateColumns: `180px repeat(${ids.length}, minmax(0, 1fr))` }}>
              <div />
              {colleges.map((c) => (
                <div key={c.id} className="p-3">
                  <Card className="overflow-hidden p-0">
                    {c.image_url && (
                      <img src={c.image_url} alt={c.name} className="h-24 w-full object-cover" />
                    )}
                    <div className="p-3">
                      <Link to="/colleges/$slug" params={{ slug: c.slug }} className="line-clamp-2 text-sm font-semibold hover:text-primary">
                        {c.name}
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-1 h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                        onClick={() => remove(c.id)}
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </Button>
                    </div>
                  </Card>
                </div>
              ))}
              {ids.length < 3 && (
                <div className="flex items-center justify-center p-3">
                  <Button variant="outline" asChild className="h-full w-full gap-1.5">
                    <Link to="/colleges"><Plus className="h-4 w-4" /> Add</Link>
                  </Button>
                </div>
              )}
            </div>

            {/* Field rows */}
            {FIELDS.map((f) => (
              <div
                key={f.key}
                className="grid border-b text-sm"
                style={{ gridTemplateColumns: `180px repeat(${ids.length}, minmax(0, 1fr))` }}
              >
                <div className="bg-secondary/40 p-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {f.label}
                </div>
                {colleges.map((c) => (
                  <div key={c.id} className="p-4">{f.render(c)}</div>
                ))}
                {ids.length < 3 && <div />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
