import { useRef, useCallback, useEffect } from 'react'

const WS_URL = (import.meta as { env: Record<string, string> }).env.VITE_WS_URL || 'ws://localhost:8000/ws'

interface UseWebSocketProps {
  onMessage: (data: Record<string, unknown>) => void
  onConnect?: () => void
  onDisconnect?: () => void
}

export function useWebSocket({ onMessage, onConnect, onDisconnect }: UseWebSocketProps) {
  const wsRef = useRef<WebSocket | null>(null)

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const ws = new WebSocket(WS_URL)

    ws.onopen = () => {
      onConnect?.()
    }

    ws.onmessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data as string) as Record<string, unknown>
        onMessage(data)
      } catch (e) {
        console.error('Failed to parse WebSocket message:', e)
      }
    }

    ws.onclose = () => {
      onDisconnect?.()
      wsRef.current = null
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    wsRef.current = ws
  }, [onMessage, onConnect, onDisconnect])

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  const sendMessage = useCallback((type: string, data: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }))
      return true
    }
    return false
  }, [])

  const isConnected = useCallback(() => {
    return wsRef.current?.readyState === WebSocket.OPEN
  }, [])

  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return { connect, disconnect, sendMessage, isConnected }
}
