import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createRoom } from '../services/api'
import { LANGUAGES } from '../types'
import { Mic, Users, Loader2, Radio } from 'lucide-react'

export default function Home() {
  const navigate = useNavigate()

  // Create room state
  const [title, setTitle] = useState('')
  const [sourceLang, setSourceLang] = useState('ko')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  // Join room state
  const [roomCode, setRoomCode] = useState('')
  const [joinError, setJoinError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setCreateError('제목을 입력해주세요.'); return }
    setCreating(true)
    setCreateError('')
    try {
      const room = await createRoom(title.trim(), sourceLang)
      navigate(`/host/${room.id}?token=${room.host_token}`)
    } catch {
      setCreateError('방 생성에 실패했습니다.')
      setCreating(false)
    }
  }

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault()
    const code = roomCode.trim().toUpperCase()
    if (!code) { setJoinError('방 코드를 입력해주세요.'); return }
    if (code.length !== 6) { setJoinError('방 코드는 6자리입니다.'); return }
    navigate(`/room/${code}`)
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
      <div className="mb-10 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Radio size={28} className="text-blue-400" />
          <h1 className="text-3xl font-bold text-white">AI 실시간 번역</h1>
        </div>
        <p className="text-zinc-400 text-sm">발표자가 말하는 내용을 각자의 언어로 실시간 번역</p>
      </div>

      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create room */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Mic size={18} className="text-blue-400" />
            <h2 className="text-lg font-semibold text-white">방 만들기</h2>
          </div>
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">발표 제목</label>
              <input
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="예: 팀 주간 회의"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">발표 언어</label>
              <select
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
              >
                {Object.entries(LANGUAGES).map(([code, { label, flag }]) => (
                  <option key={code} value={code}>{flag} {label}</option>
                ))}
              </select>
            </div>
            {createError && <p className="text-red-400 text-xs">{createError}</p>}
            <button
              type="submit"
              disabled={creating}
              className="mt-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {creating ? <><Loader2 size={14} className="animate-spin" /> 생성 중...</> : '방 만들기'}
            </button>
          </form>
        </div>

        {/* Join room */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-green-400" />
            <h2 className="text-lg font-semibold text-white">방 입장하기</h2>
          </div>
          <form onSubmit={handleJoin} className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">방 코드 (6자리)</label>
              <input
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm tracking-widest font-mono uppercase focus:outline-none focus:border-green-500"
                placeholder="ABC123"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              />
            </div>
            <p className="text-xs text-zinc-500">
              입장 후 원하는 번역 언어를 선택하면 발표 내용을 실시간으로 번역해서 보여줍니다.
            </p>
            {joinError && <p className="text-red-400 text-xs">{joinError}</p>}
            <button
              type="submit"
              className="mt-1 bg-green-700 hover:bg-green-600 text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              입장하기
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
