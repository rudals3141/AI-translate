import { useEffect, useRef, useCallback, useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useHostStore } from '../store/useStore'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { WS_URL } from '../services/api'
import { WSMessage, LANGUAGES } from '../types'
import { Mic, MicOff, Users, Copy, Check, ArrowLeft, Radio } from 'lucide-react'

export default function HostRoom() {
  const { roomId } = useParams<{ roomId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''

  const {
    roomTitle, sourceLang, transcripts, guestCount, isConnected, isRecording,
    interimText, setRoom, addTranscript, setGuestCount, setIsConnected,
    setIsRecording, setInterimText, reset,
  } = useHostStore()

  const wsRef = useRef<WebSocket | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  // WebSocket connect
  useEffect(() => {
    if (!roomId || !token) { navigate('/'); return }

    let active = true
    const ws = new WebSocket(`${WS_URL}/ws/host/${roomId}?token=${token}`)
    wsRef.current = ws

    ws.onopen = () => { if (active) setIsConnected(true) }

    ws.onmessage = (e) => {
      if (!active) return
      const msg: WSMessage = JSON.parse(e.data)
      switch (msg.type) {
        case 'connected':
          setRoom(msg.room_id, msg.title, msg.source_lang, token)
          setGuestCount(msg.guest_count ?? 0)
          break
        case 'transcript_saved':
          addTranscript({ id: msg.id, text: msg.text, sequence: msg.sequence })
          setGuestCount(msg.guest_count)
          setInterimText('')
          break
        case 'guest_count':
          setGuestCount(msg.count)
          break
      }
    }

    ws.onclose = () => { if (active) { setIsConnected(false); setIsRecording(false) } }
    ws.onerror = () => { if (active) setError('WebSocket 연결 오류') }

    return () => { active = false; ws.close(); reset() }
  }, [roomId, token])

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcripts])

  const sendTranscript = useCallback((text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'transcript', text }))
    }
  }, [])

  const { start: startSpeech, stop: stopSpeech, isSupported } = useSpeechRecognition({
    language: sourceLang,
    onInterimResult: setInterimText,
    onFinalResult: sendTranscript,
    onError: (e) => setError(e),
  })

  const handleToggle = () => {
    if (!isRecording) {
      if (!isSupported) { setError('이 브라우저는 음성 인식을 지원하지 않습니다. Chrome을 사용해주세요.'); return }
      setIsRecording(true)
      startSpeech()
    } else {
      setIsRecording(false)
      stopSpeech()
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(roomId ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const langLabel = LANGUAGES[sourceLang]?.label ?? sourceLang

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-zinc-800 px-4 py-3 flex items-center gap-3 bg-zinc-900">
        <button onClick={() => navigate('/')} className="text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <Radio size={16} className="text-blue-400" />
        <span className="font-semibold text-white truncate flex-1">{roomTitle || '로딩 중...'}</span>
        <span className="text-xs text-zinc-500">{langLabel}</span>
        <div className="flex items-center gap-1 text-zinc-400 text-xs">
          <Users size={13} />
          <span>{guestCount}</span>
        </div>
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
      </header>

      {/* Room code banner */}
      <div className="bg-blue-950 border-b border-blue-900 px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-blue-400 mb-0.5">참가자에게 공유할 방 코드</p>
          <span className="text-2xl font-mono font-bold tracking-widest text-white">{roomId}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-800 hover:bg-blue-700 text-white text-xs rounded-lg transition-colors"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? '복사됨' : '복사'}
        </button>
      </div>

      {error && (
        <div className="mx-4 mt-3 px-3 py-2 bg-red-950 border border-red-800 text-red-300 text-sm rounded-lg">
          {error}
        </div>
      )}

      {/* Transcript area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {transcripts.length === 0 && !interimText && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 text-sm gap-2">
            <Mic size={32} />
            <p>녹음 버튼을 눌러 발표를 시작하세요</p>
          </div>
        )}
        {transcripts.map((t) => (
          <div key={t.id} className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
            <p className="text-white text-sm leading-relaxed">{t.text}</p>
            <p className="text-zinc-600 text-xs mt-1">#{t.sequence + 1}</p>
          </div>
        ))}
        {interimText && (
          <div className="bg-zinc-900 border border-zinc-700 border-dashed rounded-xl px-4 py-3 opacity-70">
            <p className="text-zinc-300 text-sm leading-relaxed">{interimText}</p>
            <p className="text-zinc-600 text-xs mt-1">인식 중...</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Record button */}
      <div className="border-t border-zinc-800 px-4 py-4 flex justify-center">
        <button
          onClick={handleToggle}
          disabled={!isConnected}
          className={`flex items-center gap-2 px-8 py-3 rounded-full font-semibold text-sm transition-all disabled:opacity-40 ${
            isRecording
              ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {isRecording ? <><MicOff size={16} /> 녹음 중지</> : <><Mic size={16} /> 녹음 시작</>}
        </button>
      </div>
    </div>
  )
}
