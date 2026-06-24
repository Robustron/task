-- Supabase Schema for Simple Task Manager

-- 1. Create the 'people' table
CREATE TABLE IF NOT EXISTS people (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create the 'tasks' table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  due_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- 3. Setup Row Level Security (RLS) to allow public access (since this is a simple app without auth for now)
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to people" ON people FOR SELECT USING (true);
CREATE POLICY "Allow public insert to people" ON people FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to people" ON people FOR UPDATE USING (true);
CREATE POLICY "Allow public delete to people" ON people FOR DELETE USING (true);

CREATE POLICY "Allow public read access to tasks" ON tasks FOR SELECT USING (true);
CREATE POLICY "Allow public insert to tasks" ON tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to tasks" ON tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete to tasks" ON tasks FOR DELETE USING (true);
