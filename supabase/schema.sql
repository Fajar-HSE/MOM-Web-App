-- ============================================================
-- MOM Web App - Database Schema (FIXED: no circular RLS + email in profiles)
-- ============================================================

-- 1. TABEL PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'host', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. TABEL MEETINGS
CREATE TABLE IF NOT EXISTS public.meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final')),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. TABEL MEETING PARTICIPANTS
CREATE TABLE IF NOT EXISTS public.meeting_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(meeting_id, user_id)
);

-- 4. TABEL NOTES
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('info', 'discussion', 'decision')),
  content TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. TABEL ACTION ITEMS
CREATE TABLE IF NOT EXISTS public.action_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  task TEXT NOT NULL,
  assignee_id UUID NOT NULL REFERENCES public.profiles(id),
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'canceled', 'overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ========================
-- ROW LEVEL SECURITY
-- ========================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_items ENABLE ROW LEVEL SECURITY;

-- ========================
-- POLICIES (NO CIRCULAR REFS!)
-- ========================

-- PROFILES
CREATE POLICY "Anyone can view profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- MEETINGS (hanya milik sendiri — sederhana, tidak ada circular)
CREATE POLICY "View own meetings" ON public.meetings FOR SELECT USING (created_by = auth.uid());
CREATE POLICY "Create meetings" ON public.meetings FOR INSERT WITH CHECK (created_by = auth.uid());
CREATE POLICY "Update own meetings" ON public.meetings FOR UPDATE USING (created_by = auth.uid());
CREATE POLICY "Delete own meetings" ON public.meetings FOR DELETE USING (created_by = auth.uid());

-- MEETING PARTICIPANTS (creator meeting lihat semua, peserta lihat sendiri)
CREATE POLICY "View participants" ON public.meeting_participants FOR SELECT
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Add participants" ON public.meeting_participants FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Remove participants" ON public.meeting_participants FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));

-- NOTES (creator meeting bisa lihat/tulis)
CREATE POLICY "View notes" ON public.notes FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = notes.meeting_id AND created_by = auth.uid()));
CREATE POLICY "Insert notes" ON public.notes FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Update notes" ON public.notes FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Delete notes" ON public.notes FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));

-- ACTION ITEMS (assignee atau creator meeting)
CREATE POLICY "View action items" ON public.action_items FOR SELECT
  USING (assignee_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Insert action items" ON public.action_items FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Update action items" ON public.action_items FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));
CREATE POLICY "Delete action items" ON public.action_items FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.meetings WHERE id = meeting_id AND created_by = auth.uid()));

-- ========================
-- TRIGGER auto-create profile + store email
-- ========================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)), NEW.email);
  RETURN NEW;
END;
$$;
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();