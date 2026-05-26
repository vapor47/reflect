-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE therapy_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE quick_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_summaries ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY profiles_select ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (auth.uid() = id);

-- Therapy sessions
CREATE POLICY sessions_all ON therapy_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Messages
CREATE POLICY messages_all ON messages
  FOR ALL USING (auth.uid() = user_id);

-- Quick notes
CREATE POLICY notes_all ON quick_notes
  FOR ALL USING (auth.uid() = user_id);

-- Note clusters
CREATE POLICY clusters_select ON note_clusters
  FOR SELECT USING (auth.uid() = user_id);

-- Memory items
CREATE POLICY memory_all ON memory_items
  FOR ALL USING (auth.uid() = user_id);

-- Mood entries
CREATE POLICY mood_select ON mood_entries
  FOR SELECT USING (auth.uid() = user_id);

-- Insights
CREATE POLICY insights_select ON insights
  FOR SELECT USING (auth.uid() = user_id);

-- Session summaries
CREATE POLICY summaries_select ON session_summaries
  FOR SELECT USING (auth.uid() = user_id);

-- Embeddings: no direct client access (service role only)
ALTER TABLE note_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE safety_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE orchestration_traces ENABLE ROW LEVEL SECURITY;

-- Storage bucket policies (run in Supabase dashboard or separate migration)
-- voice-notes bucket: user can upload/read own files at {userId}/*
