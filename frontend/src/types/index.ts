export interface Room {
  id: string
  title: string
  source_lang: string
  is_active: boolean
  guest_count?: number
  host_connected?: boolean
}

export interface TranscriptItem {
  id: number
  original: string
  translated: string
  sequence: number
}

export interface StreamingItem {
  transcript_id: number
  original: string
  translated: string
}

export const LANGUAGES: Record<string, { label: string; flag: string; bcp47: string }> = {
  ko: { label: '한국어', flag: '🇰🇷', bcp47: 'ko-KR' },
  en: { label: 'English', flag: '🇺🇸', bcp47: 'en-US' },
  ja: { label: '日本語', flag: '🇯🇵', bcp47: 'ja-JP' },
  zh: { label: '中文', flag: '🇨🇳', bcp47: 'zh-CN' },
  es: { label: 'Español', flag: '🇪🇸', bcp47: 'es-ES' },
  fr: { label: 'Français', flag: '🇫🇷', bcp47: 'fr-FR' },
  de: { label: 'Deutsch', flag: '🇩🇪', bcp47: 'de-DE' },
}

export type LanguageCode = keyof typeof LANGUAGES

export type WSMessage =
  | { type: 'connected'; room_id: string; title: string; source_lang: string; guest_count?: number; target_lang?: string; host_connected?: boolean }
  | { type: 'transcript_saved'; id: number; text: string; sequence: number; guest_count: number }
  | { type: 'guest_count'; count: number }
  | { type: 'translation_start'; transcript_id: number; original: string }
  | { type: 'translation_chunk'; transcript_id: number; chunk: string }
  | { type: 'translation_complete'; transcript_id: number; translated: string }
  | { type: 'translation_error'; transcript_id: number; error: string }
  | { type: 'history_item'; transcript_id: number; original: string; translated: string; sequence: number }
  | { type: 'history_complete'; count: number }
  | { type: 'host_disconnected' }
  | { type: 'lang_changed'; lang: string }
  | { type: 'pong' }
