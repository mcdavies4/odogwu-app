import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://mnmneogcgxxxuaoafnri.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ubW5lb2djZ3h4eHVhb2FmbnJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTE5MTIsImV4cCI6MjA5MTkyNzkxMn0.dn5RobP4JinmtsBKWu-9XCXujfEZ-mDy0qTq8XjFBMI'
)
