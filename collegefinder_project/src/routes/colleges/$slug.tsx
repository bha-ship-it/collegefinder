import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MapPin, Star, Calendar, Award, GitCompare, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { SaveButton } from "@/components/SaveButton";
import { useCompare } from "@/lib/compare-store";
import { useAuth } from "@/lib/auth";
import { feesRange, inr } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/colleges/$slug")({
  component: CollegeDetail,
});

function CollegeDetail() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const { has, toggle } = useCompare();

  const { data: college, isLoading } = useQuery({
    queryKey: ["college", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("colleges").select("*").eq("slug", slug).maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  const { data: courses = [] } = useQuery({
    queryKey: ["courses", college?.id],
    enabled: !!college,
    queryFn: async () => {
      const { data } = await supabase.from("courses").select("*").eq("college_id", college!.id).order("degree");
      return data ?? [];
    },
  });

  const { data: reviews = [], refetch: refetchReviews } = useQuery({
    queryKey: ["reviews", college?.id],
    enabled: !!college,
    queryFn: async () => {
      const { data } = await supabase
        .from("reviews")
        .select("*")
        .eq("college_id", college!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Skeleton className="h-60 w-full rounded-lg" />
        <Skeleton className="mt-6 h-8 w-1/2" />
      </div>
    );
  }
  if (!college) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/colleges" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to colleges
      </Link>

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        {college.image_url && (
          <div className="relative h-56 w-full md:h-72">
            <img src={college.image_url} alt={college.name} className="h-full w-full object-cover" />
            <div className="absolute right-3 top-3">
              <SaveButton collegeId={college.id} />
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{college.type}</Badge>
              {college.accreditation && <Badge variant="outline">{college.accreditation}</Badge>}
              <div className="flex items-center gap-1 text-sm">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                <span className="font-medium">{Number(college.rating).toFixed(1)}</span>
              </div>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{college.name}</h1>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {college.city}, {college.state}</span>
              {college.established && (
                <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" /> Est. {college.established}</span>
              )}
              {college.accreditation && (
                <span className="inline-flex items-center gap-1"><Award className="h-4 w-4" /> {college.accreditation}</span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant={has(college.id) ? "secondary" : "outline"}
              onClick={() => toggle(college.id)}
              className="gap-1.5"
            >
              <GitCompare className="h-4 w-4" />
              {has(college.id) ? "In comparison" : "Add to compare"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t bg-secondary/30 p-6 md:grid-cols-4">
          <Stat label="Tuition fees" value={feesRange(college.fees_min, college.fees_max)} />
          <Stat label="Avg. package" value={inr(college.placement_avg)} />
          <Stat label="Highest package" value={inr(college.placement_highest)} />
          <Stat label="Placement rate" value={`${college.placement_rate}%`} />
        </div>
      </div>

      <Tabs defaultValue="overview" className="mt-8">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="courses">Courses ({courses.length})</TabsTrigger>
          <TabsTrigger value="placements">Placements</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card className="p-6 text-sm leading-relaxed text-foreground">
            {college.overview || "No overview available."}
          </Card>
        </TabsContent>

        <TabsContent value="courses" className="mt-4">
          <Card className="overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Degree</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Fees</th>
                  <th className="px-4 py-3 text-right">Seats</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.degree}</td>
                    <td className="px-4 py-3">{Number(c.duration_years)} yrs</td>
                    <td className="px-4 py-3">{inr(c.fees)}</td>
                    <td className="px-4 py-3 text-right">{c.seats}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>

        <TabsContent value="placements" className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Stat label="Average package" value={inr(college.placement_avg)} large />
            <Stat label="Highest package" value={inr(college.placement_highest)} large />
            <Stat label="Placement rate" value={`${college.placement_rate}%`} large />
          </div>
        </TabsContent>

        <TabsContent value="reviews" className="mt-4 space-y-4">
          {user && (
            <ReviewForm collegeId={college.id} onCreated={() => refetchReviews()} />
          )}
          {!user && (
            <Card className="p-4 text-sm text-muted-foreground">
              <Link to="/auth" className="text-primary underline">Sign in</Link> to write a review.
            </Card>
          )}
          {reviews.length === 0 && <p className="text-sm text-muted-foreground">No reviews yet.</p>}
          {reviews.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="font-medium">{r.author_name}</div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${i < r.rating ? "fill-amber-500 text-amber-500" : "text-muted"}`}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-1 font-semibold">{r.title}</div>
              <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value, large }: { label: string; value: string; large?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={large ? "mt-1 text-2xl font-semibold" : "mt-0.5 font-semibold"}>{value}</div>
    </div>
  );
}

function ReviewForm({ collegeId, onCreated }: { collegeId: string; onCreated: () => void }) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);

  return (
    <Card className="p-4">
      <div className="text-sm font-medium">Share your experience</div>
      <div className="mt-3 grid gap-2">
        <Input placeholder="Review title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <Textarea placeholder="Tell others about academics, campus, placements…" value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Rating:</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => setRating(n)} type="button">
              <Star className={`h-5 w-5 ${n <= rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground"}`} />
            </button>
          ))}
        </div>
        <div>
          <Button
            disabled={busy || !title.trim() || !body.trim()}
            onClick={async () => {
              setBusy(true);
              const { error } = await supabase.from("reviews").insert({
                college_id: collegeId,
                user_id: user!.id,
                author_name: user!.email?.split("@")[0] ?? "Student",
                title: title.trim(),
                body: body.trim(),
                rating,
              });
              setBusy(false);
              if (error) toast.error(error.message);
              else {
                toast.success("Review posted");
                setTitle("");
                setBody("");
                onCreated();
              }
            }}
          >
            Post review
          </Button>
        </div>
      </div>
    </Card>
  );
}
