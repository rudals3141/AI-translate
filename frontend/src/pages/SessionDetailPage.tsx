import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchSession, getAudioUrl } from '../services/api'
import { SessionDetail, LANGUAGES } from '../types'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import {
  ArrowLeft,
  Sparkles,
  Mic,
  ChevronDown,
  ChevronUp,
  Loader2,
  Play,
  Pause,
} from 'lucide-react'

function AudioPlayer({ sessionId }: { sessionId: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
    } else {
      audio.play()
    }
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-3 flex items-center gap-3">
      <audio
        ref={audioRef}
        src={getAudioUrl(sessionId)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime((e.target as HTMLAudioElement).currentTime)}
        onLoadedMetadata={(e) => setDuration((e.target as HTMLAudioElement).duration)}
      />
      <button
        onClick={toggle}
        className="w-8 h-8 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center transition-colors flex-shrink-0"
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div className="flex-1">
        <input
          type="range"
          min={0}
          max={duration || 1}
          value={currentTime}
          onChange={(e) => {
            const t = Number(e.target.value)
            if (audioRef.current) audioRef.current.currentTime = t
            setCurrentTime(t)
          }}
          className="w-full accent-indigo-500 h-1"
        />
      </div>
      <span className="text-xs text-zinc-400 flex-shrink-0 w-16 text-right">
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>
    </div>
  )
}

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [summaryOpen, setSummaryOpen] = useState(true)

  useEffect(() => {
    if (!sessionId) return
    fetchSession(sessionId)
      .then(setSession)
      .finally(() => setLoading(false))
  }, [sessionId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-zinc-500">
        <Loader2 size={20} className="animate-spin mr-2" />
        불러오는 중...
      </div>
    )
  }

  if (!session) {
    return (
      <div className="text-center py-20 text-zinc-600">
        <p>세션을 찾을 수 없습니다</p>
        <Link to="/history" className="text-indigo-400 text-sm mt-2 inline-block">
          ← 목록으로
        </Link>
      </div>
    )
  }

  const srcLang = LANGUAGES[session.source_lang]
  const tgtLang = LANGUAGES[session.target_lang]

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      <div className="flex items-start gap-3">
        <Link
          to="/history"
          className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors mt-0.5"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-semibold">{session.title || '제목 없음'}</h1>
          <div className="flex items-center gap-2 mt-1 text-sm text-zinc-500">
            <span>
              {srcLang?.flag} {srcLang?.label}
            </span>
            <span>→</span>
            <span>
              {tgtLang?.flag} {tgtLang?.label}
            </span>
            <span className="text-zinc-700">•</span>
            <span>
              {format(parseISO(session.created_at), 'yyyy년 M월 d일 HH:mm', { locale: ko })}
            </span>
          </div>
        </div>
      </div>

      {session.has_audio && sessionId && (
        <div>
          <div className="flex items-center gap-1.5 mb-2 text-sm font-medium text-zinc-400">
            <Mic size={14} />
            녹음 파일
          </div>
          <AudioPlayer sessionId={sessionId} />
        </div>
      )}

      {session.ai_summary && (
        <div className="bg-zinc-900 border border-purple-900/50 rounded-2xl overflow-hidden">
          <button
            onClick={() => setSummaryOpen(!summaryOpen)}
            className="w-full flex items-center gap-2 px-4 py-3 hover:bg-zinc-800/50 transition-colors"
          >
            <Sparkles size={14} className="text-purple-400" />
            <span className="text-sm font-medium text-purple-300 flex-1 text-left">AI 요약</span>
            {summaryOpen ? (
              <ChevronUp size={14} className="text-zinc-500" />
            ) : (
              <ChevronDown size={14} className="text-zinc-500" />
            )}
          </button>
          {summaryOpen && (
            <div className="px-4 pb-4">
              <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {session.ai_summary}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-2 gap-4 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/50">
          <div className="text-xs font-medium text-zinc-400">
            {srcLang?.flag} {srcLang?.label} (원본)
          </div>
          <div className="text-xs font-medium text-zinc-400">
            {tgtLang?.flag} {tgtLang?.label} (번역)
          </div>
        </div>
        {session.transcripts.length === 0 ? (
          <div className="text-center py-10 text-zinc-600 text-sm">기록된 내용이 없습니다</div>
        ) : (
          <div className="px-4">
            {session.transcripts.map((t) => (
              <div
                key={t.id}
                className="grid grid-cols-2 gap-4 py-3 border-b border-zinc-800/50 last:border-0"
              >
                <p className="text-sm text-zinc-300 leading-relaxed">{t.original_text}</p>
                <p className="text-sm text-white leading-relaxed">{t.translated_text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
