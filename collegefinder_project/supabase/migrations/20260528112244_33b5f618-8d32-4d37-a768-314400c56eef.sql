
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE public.colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  country text NOT NULL DEFAULT 'India',
  type text NOT NULL DEFAULT 'Private',
  established int,
  rating numeric(2,1) NOT NULL DEFAULT 0,
  fees_min int NOT NULL DEFAULT 0,
  fees_max int NOT NULL DEFAULT 0,
  image_url text,
  overview text,
  placement_avg int NOT NULL DEFAULT 0,
  placement_highest int NOT NULL DEFAULT 0,
  placement_rate int NOT NULL DEFAULT 0,
  accreditation text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX colleges_city_idx ON public.colleges(city);
CREATE INDEX colleges_state_idx ON public.colleges(state);
CREATE INDEX colleges_type_idx ON public.colleges(type);
CREATE INDEX colleges_rating_idx ON public.colleges(rating DESC);
CREATE INDEX colleges_fees_idx ON public.colleges(fees_min);
CREATE INDEX colleges_name_trgm ON public.colleges USING gin (name gin_trgm_ops);
GRANT SELECT ON public.colleges TO anon, authenticated;
GRANT ALL ON public.colleges TO service_role;
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Colleges viewable by everyone" ON public.colleges FOR SELECT USING (true);

CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  name text NOT NULL,
  degree text NOT NULL,
  duration_years numeric(2,1) NOT NULL DEFAULT 4,
  fees int NOT NULL DEFAULT 0,
  seats int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX courses_college_idx ON public.courses(college_id);
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Courses viewable by everyone" ON public.courses FOR SELECT USING (true);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  rating int NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_college_idx ON public.reviews(college_id);
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews viewable by everyone" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Auth users write reviews" ON public.reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.saved_colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, college_id)
);
CREATE INDEX saved_colleges_user_idx ON public.saved_colleges(user_id);
GRANT SELECT, INSERT, DELETE ON public.saved_colleges TO authenticated;
GRANT ALL ON public.saved_colleges TO service_role;
ALTER TABLE public.saved_colleges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own saves" ON public.saved_colleges FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users add own saves" ON public.saved_colleges FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own saves" ON public.saved_colleges FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.saved_comparisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Comparison',
  college_ids uuid[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX saved_comparisons_user_idx ON public.saved_comparisons(user_id);
GRANT SELECT, INSERT, DELETE ON public.saved_comparisons TO authenticated;
GRANT ALL ON public.saved_comparisons TO service_role;
ALTER TABLE public.saved_comparisons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own comparisons" ON public.saved_comparisons FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users add own comparisons" ON public.saved_comparisons FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comparisons" ON public.saved_comparisons FOR DELETE TO authenticated USING (auth.uid() = user_id);
