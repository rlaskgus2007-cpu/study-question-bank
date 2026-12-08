import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configured = Boolean(url && key && !url.includes('YOUR_PROJECT') && !key.includes('YOUR_SUPABASE'))
export const supabase = configured ? createClient(url!, key!) : null

export type Subject = { id: string; name: string }
export type Chapter = { id: string; subject_id: string; name: string }
export type Question = {
  id: string; chapter_id: string; question_text: string; options: string[];
  answer_index: number; explanation: string; sort_order: number
}
