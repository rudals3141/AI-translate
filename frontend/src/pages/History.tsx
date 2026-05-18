import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchSessions, deleteSession } from '../services/api'
import { SessionSummary, LANGUAGES } from '../types'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import {
  History as HistoryIcon,
  Mic,
  Sparkles,
  Trash2,
  ChevronRight,
  Loader2,
} from 'lucide-react'

export default function History() {
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = async () => {
    try {
      const data = await fetchSessions()
      setSessions(data)
    } catch (e) {
      console.error('Failed to load sessions', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm('이 세션을 삭제하시겠습니까?')) return
    setDeletingId(id)
    try {
      await deleteSession(id)
      setSessions((prev) => prev.filter((s) => s.id !== id))
    } catch {
      alert('삭제 실패')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-zinc-500">
        <Loader2 size={20} className="animate-spin mr-2" />
        불러오는 중...
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <HistoryIcon size={20} className="text-zinc-400" />
        <h1 className="text-xl font-semibold">번역 기록</h1>
        <span className="ml-auto text-sm text-zinc-500">{sessions.length}개</span>
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-20 text-zinc-600">
          <div className="text-4xl mb-3">🎙️</div>
          <p>아직 번역 기록이 없습니다</p>
          <Link
            to="/"
            className="inline-block mt-4 text-sm text-indigo-400 hover:text-indigo-300"
          >
            첫 번역 시작하기 →
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => {
            const srcLang = LANGUAGES[session.source_lang]
            const tgtLang = LANGUAGES[session.target_lang]
            return (
              <Link
                key={session.id}
                to={`/history/${session.id}`}
                className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl px-4 py-3.5 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-sm truncate">
                      {session.title || '제목 없음'}
                    </p>
                    {session.has_summary && (
                      <Sparkles size={12} className="text-purple-400 flex-shrink-0" />
                    )}
                    {session.has_audio && (
                      <Mic size={12} className="text-indigo-400 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>
                      {srcLang?.flag} {srcLang?.label ?? session.source_lang}
                    </span>
                    <span>→</span>
                    <span>
                      {tgtLang?.flag} {tgtLang?.label ?? session.target_lang}
                    </span>
                    <span className="text-zinc-700">•</span>
                    <span>
                      {format(parseISO(session.created_at), 'M월 d일 HH:mm', { locale: ko })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={(e) => handleDelete(e, session.id)}
                    disabled={deletingId === session.id}
                    className="p-1.5 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-red-950/30 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    {deletingId === session.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                  <ChevronRight size={16} className="text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
