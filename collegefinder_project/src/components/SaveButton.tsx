import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export function SaveButton({ collegeId }: { collegeId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setSaved(false);
      return;
    }
    supabase
      .from("saved_colleges")
      .select("id")
      .eq("user_id", user.id)
      .eq("college_id", collegeId)
      .maybeSingle()
      .then(({ data }) => setSaved(!!data));
  }, [user, collegeId]);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Sign in to save colleges");
      navigate({ to: "/auth" });
      return;
    }
    setLoading(true);
    if (saved) {
      await supabase.from("saved_colleges").delete().eq("user_id", user.id).eq("college_id", collegeId);
      setSaved(false);
      toast.success("Removed from saved");
    } else {
      const { error } = await supabase.from("saved_colleges").insert({ user_id: user.id, college_id: collegeId });
      if (error) toast.error(error.message);
      else {
        setSaved(true);
        toast.success("Saved");
      }
    }
    setLoading(false);
  };

  return (
    <Button
      size="icon"
      variant="secondary"
      className="h-8 w-8 rounded-full bg-background/90 shadow-sm"
      onClick={onClick}
      disabled={loading}
      aria-label={saved ? "Unsave college" : "Save college"}
    >
      {saved ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
    </Button>
  );
}
