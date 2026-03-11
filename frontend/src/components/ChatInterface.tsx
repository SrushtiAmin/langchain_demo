import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'

interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
}

interface Source {
  fileName: string
  chunkIndex: number
  preview: string
}

interface ChatInterfaceProps {
  userId: string
  sessionId: string
  messages: Message[]
  onMessageSent: (message: Message) => void
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  userId,
  sessionId,
  messages,
  onMessageSent
}) => {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sources, setSources] = useState<Source[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      createdAt: new Date().toISOString()
    }

    onMessageSent(userMessage)
    setInput('')
    setLoading(true)
    setSources([])

    try {
      const response = await axios.post('http://localhost:5000/api/chat/ask', {
        userId,
        sessionId,
        question: input
      })

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data.answer,
        createdAt: new Date().toISOString()
      }

      onMessageSent(assistantMessage)
      setSources(response.data.sources || [])
    } catch (error: any) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: error.response?.data?.error || 'Failed to get response',
        createdAt: new Date().toISOString()
      }
      onMessageSent(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-interface">
      <div className="messages-container">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-content">
              {message.role === 'assistant' ? (
                <ReactMarkdown>{message.content}</ReactMarkdown>
              ) : (
                <p>{message.content}</p>
              )}
            </div>
            <div className="message-time">
              {new Date(message.createdAt).toLocaleTimeString()}
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="message assistant">
            <div className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {sources.length > 0 && (
        <div className="sources">
          <h4>Sources:</h4>
          {sources.map((source, index) => (
            <div key={index} className="source-item">
              <strong>{source.fileName}</strong> (Chunk {source.chunkIndex})
              <p>{source.preview}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your PDF..."
          disabled={loading}
          className="message-input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="send-button">
          {loading ? '...' : 'Send'}
        </button>
      </form>
      <style jsx>{`
        .chat-interface {
          display: flex;
          flex-direction: column;
          height: 100vh;
          max-width: 800px;
          margin: 0 auto;
        }

        .messages-container {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          background: #f5f5f5;
        }

        .message {
          margin-bottom: 16px;
          max-width: 80%;
        }

        .message.user {
          margin-left: auto;
          background: #007bff;
          color: white;
          padding: 12px 16px;
          border-radius: 18px 18px 4px 18px;
        }

        .message.assistant {
          margin-right: auto;
          background: white;
          border: 1px solid #e0e0e0;
          padding: 12px 16px;
          border-radius: 18px 18px 18px 4px;
        }

        .message.system {
          margin-right: auto;
          background: #f8f9fa;
          color: #666;
          padding: 8px 12px;
          border-radius: 12px;
          font-style: italic;
          font-size: 14px;
        }

        .message-content {
          margin-bottom: 4px;
        }

        .message-time {
          font-size: 12px;
          opacity: 0.7;
        }

        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: 12px 16px;
        }

        .typing-indicator span {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #666;
          animation: typing 1.4s infinite;
        }

        .typing-indicator span:nth-child(2) {
          animation-delay: 0.2s;
        }

        .typing-indicator span:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes typing {
          0%, 60%, 100% {
            transform: translateY(0);
          }
          30% {
            transform: translateY(-10px);
          }
        }

        .sources {
          padding: 16px 20px;
          background: #e8f4fd;
          border-top: 1px solid #d0e8f7;
        }

        .sources h4 {
          margin: 0 0 12px 0;
          color: #0066cc;
        }

        .source-item {
          background: white;
          padding: 8px 12px;
          border-radius: 6px;
          margin-bottom: 8px;
          font-size: 14px;
        }

        .source-item strong {
          color: #0066cc;
        }

        .source-item p {
          margin: 4px 0 0 0;
          color: #666;
          font-style: italic;
        }

        .input-form {
          display: flex;
          padding: 20px;
          background: white;
          border-top: 1px solid #e0e0e0;
          gap: 12px;
        }

        .message-input {
          flex: 1;
          padding: 12px 16px;
          border: 1px solid #ccc;
          border-radius: 25px;
          outline: none;
          font-size: 16px;
        }

        .message-input:focus {
          border-color: #007bff;
        }

        .send-button {
          padding: 12px 24px;
          background: #007bff;
          color: white;
          border: none;
          border-radius: 25px;
          cursor: pointer;
          font-weight: bold;
        }

        .send-button:hover:not(:disabled) {
          background: #0056b3;
        }

        .send-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  )
}
