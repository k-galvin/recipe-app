-- Supabase RLS Audit & Lockdown Script for Mise (Recipe Repository)
-- Shared project: oaqzbymmhusbhvscfcrp.supabase.co
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6

-- ============================================================================
-- 1. TABLE: mise_recipes
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.mise_recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  source TEXT,
  source_url TEXT,
  prep_time_minutes INTEGER DEFAULT 0,
  cook_time_minutes INTEGER DEFAULT 0,
  servings INTEGER DEFAULT 2,
  tags JSONB DEFAULT '[]'::jsonb,
  image_url TEXT,
  ingredients JSONB DEFAULT '[]'::jsonb,
  instructions JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.mise_recipes ENABLE ROW LEVEL SECURITY;

-- Remove legacy permissive policies (never use USING (true) or auth.role() = 'authenticated' for writes)
DROP POLICY IF EXISTS "Allow anon all on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Allow authenticated all on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Enable all access for all users" ON public.mise_recipes;
DROP POLICY IF EXISTS "Public read access on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner write access on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner insert on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner update on mise_recipes" ON public.mise_recipes;
DROP POLICY IF EXISTS "Owner delete on mise_recipes" ON public.mise_recipes;

-- Public read-only access (or replace USING (true) with auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid for private reads)
CREATE POLICY "Public read access on mise_recipes"
ON public.mise_recipes
FOR SELECT
TO anon, authenticated
USING (true);

-- Owner-only writes locked to your specific auth.uid()
CREATE POLICY "Owner insert on mise_recipes"
ON public.mise_recipes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner update on mise_recipes"
ON public.mise_recipes
FOR UPDATE
TO authenticated
USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

CREATE POLICY "Owner delete on mise_recipes"
ON public.mise_recipes
FOR DELETE
TO authenticated
USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- ============================================================================
-- 2. STORAGE BUCKET: mise-images
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('mise-images', 'mise-images', true)
ON CONFLICT (id) DO NOTHING;

-- storage.objects has RLS enabled by default in Supabase; drop any permissive mise-images policies
DROP POLICY IF EXISTS "Allow anon all on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Public read access on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner insert on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner update on mise-images" ON storage.objects;
DROP POLICY IF EXISTS "Owner delete on mise-images" ON storage.objects;

-- Public read access for recipe images
CREATE POLICY "Public read access on mise-images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'mise-images');

-- Owner-only uploads, updates, and deletes locked to your specific auth.uid()
CREATE POLICY "Owner insert on mise-images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'mise-images'
  AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
);

CREATE POLICY "Owner update on mise-images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'mise-images'
  AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
)
WITH CHECK (
  bucket_id = 'mise-images'
  AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
);

CREATE POLICY "Owner delete on mise-images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'mise-images'
  AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
);

-- ============================================================================
-- 3. AUDIT QUERY: Verify no permissive write policies remain
-- ============================================================================
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE (schemaname = 'public' AND tablename = 'mise_recipes')
   OR (schemaname = 'storage' AND tablename = 'objects' AND (qual LIKE '%mise-images%' OR with_check LIKE '%mise-images%'));
