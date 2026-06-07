import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useGuestStore } from '../store/useStore'
import { WS_URL } from '../services/api'
import { WSMessage, LANGUAGES } from '../types'
import { ArrowLeft, Globe, Loader2, WifiOff } from 'lucide-react'

export default function GuestRoom() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()

  const {
    roomTitle, sourceLang, targetLang, translations, streaming, historyLoaded,
    isConnected, hostConnected,
    setRoom, setTargetLang, addHistoryItem, setHistoryLoaded,
    startStreaming, appendChunk, completeStreaming,
    setIsConnected, setHostConnected, reset,
  } = useGuestStore()

  const wsRef = useRef<WebSocket | null>(null)
  const [error, setError] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [selectedLang, setSelectedLang] = useState('en')
  const [joined, setJoined] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [translations, streaming])

  const connect = (lang: string) => {
    if (!roomId) return
    setLoadingHistory(true)
    setError('')

    const ws = new WebSocket(`${WS_URL}/ws/guest/${roomId}?lang=${lang}`)
    wsRef.current = ws

    ws.onopen = () => { setIsConnected(true); setJoined(true) }

    ws.onmessage = (e) => {
      const msg: WSMessage = JSON.parse(e.data)
      switch (msg.type) {
        case 'connected':
          setRoom(msg.room_id, msg.title, msg.source_lang)
          setHostConnected(msg.host_connected ?? false)
          break
        case 'history_item':
          addHistoryItem({
            id: msg.transcript_id,
            original: msg.original,
            translated: msg.translated,
            sequence: msg.sequence,
          })
          break
        case 'history_complete':
          setHistoryLoaded(true)
          setLoadingHistory(false)
          break
        case 'translation_start':
          startStreaming(msg.transcript_id, msg.original)
          break
        case 'translation_chunk':
          appendChunk(msg.transcript_id, msg.chunk)
          break
        case 'translation_complete':
          completeStreaming(msg.transcript_id, msg.translated)
          break
        case 'host_disconnected':
          setHostConnected(false)
          break
      }
    }

    ws.onclose = () => { setIsConnected(false); setLoadingHistory(false) }
    ws.onerror = () => { setError('연결에 실패했습니다. 방 코드를 확인해주세요.'); setLoadingHistory(false) }
  }

  useEffect(() => {
    return () => { wsRef.current?.close(); reset() }
  }, [])

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault()
    setTargetLang(selectedLang)
    connect(selectedLang)
  }

  const sourceLangLabel = LANGUAGES[sourceLang]?.label
  const targetLangLabel = LANGUAGES[targetLang]?.label

  // Language select screen
  if (!joined) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <button onClick={() => navigate('/')} className="text-zinc-400 hover:text-white mb-4 flex items-center gap-1 text-sm transition-colors">
            <ArrowLeft size={14} /> 홈으로
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Globe size={18} className="text-green-400" />
            <h2 className="text-lg font-semibold text-white">번역 언어 선택</h2>
          </div>
          <p className="text-zinc-500 text-xs mb-4">방 코드: <span className="font-mono text-zinc-300">{roomId}</span></p>
          <form onSubmit={handleJoin} className="flex flex-col gap-3">
            <select
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
            >
              {Object.entries(LANGUAGES).map(([code, { label, flag }]) => (
                <option key={code} value={code}>{flag} {label}</option>
              ))}
            </select>
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button
              type="submit"
              className="bg-green-700 hover:bg-green-600 text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              입장하기
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-zinc-800 px-4 py-3 flex items-center gap-3 bg-zinc-900">
        <button onClick={() => navigate('/')} className="text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <span className="font-semibold text-white truncate flex-1">{roomTitle || roomId}</span>
        {sourceLangLabel && targetLangLabel && (
          <span className="text-xs text-zinc-500">{sourceLangLabel} → {targetLangLabel}</span>
        )}
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
      </header>

      {/* Status bar */}
      {!hostConnected && historyLoaded && (
        <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-zinc-400 text-xs">
          <WifiOff size={12} />
          발표자가 아직 연결되지 않았거나 발표가 종료되었습니다.
        </div>
      )}

      {/* Translation area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loadingHistory && (
          <div className="flex items-center justify-center gap-2 text-zinc-500 text-sm py-8">
            <Loader2 size={16} className="animate-spin" />
            번역 기록 불러오는 중...
          </div>
        )}

        {!loadingHistory && translations.length === 0 && !streaming && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 text-sm gap-2 py-16">
            <Globe size={32} />
            <p>발표자가 말을 시작하면 번역이 표시됩니다</p>
          </div>
        )}

        {translations.map((t) => (
          <div key={t.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <p className="text-zinc-500 text-xs mb-1">{t.original}</p>
            <p className="text-white text-sm leading-relaxed font-medium">{t.translated}</p>
          </div>
        ))}

        {streaming && (
          <div className="bg-zinc-900 border border-zinc-700 border-dashed rounded-xl p-4">
            <p className="text-zinc-500 text-xs mb-1">{streaming.original}</p>
            <p className="text-white text-sm leading-relaxed">
              {streaming.translated}
              <span className="inline-block w-1 h-4 bg-blue-400 ml-0.5 animate-pulse align-middle" />
            </p>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  )
}
