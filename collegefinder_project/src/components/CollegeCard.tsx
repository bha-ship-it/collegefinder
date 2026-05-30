import { Link } from "@tanstack/react-router";
import { MapPin, Star, IndianRupee, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { SaveButton } from "@/components/SaveButton";
import { useCompare } from "@/lib/compare-store";
import { feesRange, inr } from "@/lib/format";

export type CollegeRow = {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  type: string;
  rating: number;
  fees_min: number;
  fees_max: number;
  image_url: string | null;
  placement_avg: number;
};

export function CollegeCard({ college }: { college: CollegeRow }) {
  const { has, toggle, ids } = useCompare();
  const checked = has(college.id);
  const disabled = !checked && ids.length >= 3;

  return (
    <Card className="group relative flex flex-col overflow-hidden p-0 transition hover:shadow-md">
      <Link to="/colleges/$slug" params={{ slug: college.slug }} className="block">
        <div className="relative h-40 w-full overflow-hidden bg-muted">
          {college.image_url && (
            <img
              src={college.image_url}
              alt={college.name}
              loading="lazy"
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          )}
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {college.rating.toFixed(1)}
          </div>
        </div>
      </Link>
      <div className="absolute right-2 top-2 z-10">
        <SaveButton collegeId={college.id} />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to="/colleges/$slug" params={{ slug: college.slug }} className="line-clamp-2 font-semibold leading-tight hover:text-primary">
            {college.name}
          </Link>
          <Badge variant="secondary" className="shrink-0 text-xs">{college.type}</Badge>
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {college.city}, {college.state}
        </div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-1.5 text-foreground">
            <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="truncate">{feesRange(college.fees_min, college.fees_max)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-foreground">
            <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="truncate">{inr(college.placement_avg)} avg</span>
          </div>
        </div>
        <label className="mt-2 flex cursor-pointer items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
          <Checkbox
            checked={checked}
            disabled={disabled}
            onCheckedChange={() => toggle(college.id)}
          />
          Add to compare
        </label>
      </div>
    </Card>
  );
}
