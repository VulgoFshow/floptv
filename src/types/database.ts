export type StreamConfig = {
  id: number
  youtube_url: string | null
  youtube_id: string | null
  title: string
  description: string
  is_live: boolean
  tv_mode: boolean
  auto_repeat: boolean
  stream_started_at: string | null
  current_video_index: number
  interval_active: boolean
  interval_message: string
  updated_at: string
}

export type PlaylistItem = {
  id: string
  title: string | null
  youtube_id: string
  youtube_url: string | null
  duration_seconds: number | null
  position: number
  created_at: string
}

export type ChatMessage = {
  id: string
  user_id: string | null
  username: string
  message: string
  created_at: string
}

export type LikeTotal = {
  user_id: string
  username: string
  total: number
  updated_at: string
}

export type LowerThird = {
  id: string
  title: string
  subtitle: string | null
  position: string
  style: string
  animation: string
  accent_color: string
  text_color: string
  bg_color: string
  subtitle_color: string
  badge: string | null
  image_url: string | null
  is_active: boolean
  created_at: string
}

export type Profile = {
  id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
  is_admin: boolean
  created_at: string
}

export type ScheduleItem = {
  id: string
  title: string
  description: string | null
  starts_at: string
  image_url: string | null
  created_at: string
}
