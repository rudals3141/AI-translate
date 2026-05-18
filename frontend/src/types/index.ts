export interface TranscriptItem {
  id: number
  original: string
  translated: string
  timestamp: string
}

export interface SessionSummary {
  id: string
  title: string
  source_lang: string
  target_lang: string
  created_at: string
  ended_at: string | null
  has_audio: boolean
  has_summary: boolean
}

export interface SessionDetail extends SessionSummary {
  ai_summary: string | null
  transcripts: {
    id: number
    original_text: string
    translated_text: string
    timestamp: string
  }[]
}

export const LANGUAGES: Record<string, { label: string; flag: string; bcp47: string }> = {
  auto: { label: 'Auto-detect', flag: '🌐', bcp47: '' },
  ko: { label: '한국어', flag: '🇰🇷', bcp47: 'ko-KR' },
  en: { label: 'English', flag: '🇺🇸', bcp47: 'en-US' },
  ja: { label: '日本語', flag: '🇯🇵', bcp47: 'ja-JP' },
  zh: { label: '中文', flag: '🇨🇳', bcp47: 'zh-CN' },
  es: { label: 'Español', flag: '🇪🇸', bcp47: 'es-ES' },
  fr: { label: 'Français', flag: '🇫🇷', bcp47: 'fr-FR' },
  de: { label: 'Deutsch', flag: '🇩🇪', bcp47: 'de-DE' },
}

export type WsMessageType =
  | 'session_started'
  | 'translation_start'
  | 'translation_chunk'
  | 'translation_complete'
  | 'summary_generating'
  | 'summary'
  | 'error'

export interface WsMessage {
  type: WsMessageType
  data: Record<string, unknown>
}
