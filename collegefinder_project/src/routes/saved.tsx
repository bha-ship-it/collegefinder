import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Bookmark, GitCompare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { CollegeCard, type CollegeRow } from "@/components/CollegeCard";
import { toast } from "sonner";

export const Route = createFileRoute("/saved")({
  head: () => ({ meta: [{ title: "Saved — CollegeFinder" }] }),
  component: SavedPage,
});

function SavedPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const saved = useQuery({
    queryKey: ["saved-colleges", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<CollegeRow[]> => {
      const { data } = await supabase
        .from("saved_colleges")
        .select("college_id, colleges(id,slug,name,city,state,type,rating,fees_min,fees_max,image_url,placement_avg)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return (data ?? []).map((r: any) => r.colleges).filter(Boolean);
    },
  });

  const comparisons = useQuery({
    queryKey: ["saved-comparisons", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("saved_comparisons")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  if (!user) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Your saved items</h1>

      <section className="mt-8">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-medium">
          <Bookmark className="h-5 w-5 text-primary" /> Saved colleges
        </h2>
        {saved.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72" />)}
          </div>
        ) : saved.data?.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {saved.data.map((c) => <CollegeCard key={c.id} college={c} />)}
          </div>
        ) : (
          <Card className="p-6 text-sm text-muted-foreground">
            You haven't saved any colleges yet. <Link to="/colleges" className="text-primary underline">Browse colleges</Link>.
          </Card>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-medium">
          <GitCompare className="h-5 w-5 text-primary" /> Saved comparisons
        </h2>
        {comparisons.data?.length ? (
          <div className="space-y-2">
            {comparisons.data.map((c) => (
              <Card key={c.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">{c.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.college_ids.length} colleges · {new Date(c.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      localStorage.setItem("compare:ids", JSON.stringify(c.college_ids));
                      window.dispatchEvent(new Event("compare:changed"));
                      navigate({ to: "/compare" });
                    }}
                  >
                    Open
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={async () => {
                      await supabase.from("saved_comparisons").delete().eq("id", c.id);
                      toast.success("Removed");
                      comparisons.refetch();
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6 text-sm text-muted-foreground">No saved comparisons yet.</Card>
        )}
      </section>
    </div>
  );
}
