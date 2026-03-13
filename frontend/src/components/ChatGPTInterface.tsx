import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { FileViewer } from './FileViewer'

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

interface ChatGPTInterfaceProps {
  userId: string
  sessionId: string
  messages: Message[]
  onMessageSent: (message: Message) => void
  onNewDocument: () => void
  pdfUrl,
  pdfFileName
}

export const ChatGPTInterface: React.FC<ChatGPTInterfaceProps> = ({
  userId,
  sessionId,
  messages,
  onMessageSent,
  onNewDocument,
  pdfUrl,
  pdfFileName
}) => {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sources, setSources] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [input])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      createdAt: new Date().toISOString()
    }

    onMessageSent(userMessage)
    const currentInput = input
    setInput('')
    setLoading(true)
    setSources([])

    try {
      console.log('Sending question:', currentInput)
      const response = await axios.post('/api/chat/ask', {
        userId,
        sessionId,
        question: currentInput
      })

      console.log('=== API RESPONSE ===')
      console.log('Full response:', response)
      console.log('Response data:', response.data)
      console.log('Response success:', response.data.success)
      console.log('Response answer:', response.data.answer)
      console.log('Response answer type:', typeof response.data.answer)
      console.log('Response answer length:', response.data.answer?.length)

      if (!response.data.success || !response.data.answer) {
        console.error('API returned no answer!')
        alert('Debug: No answer received from backend')
        return
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data.answer || 'No answer received from backend',
        createdAt: new Date().toISOString()
      }

      console.log('=== CREATING MESSAGE ===')
      console.log('Assistant message:', assistantMessage)
      console.log('About to call onMessageSent')
      
      onMessageSent(assistantMessage)
      
      console.log('=== MESSAGE SENT ===')
      setSources(response.data.sources || [])
    } catch (error: any) {
      console.error('Chat error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: error.response?.data?.error || 'Failed to get response. Please try again.',
        createdAt: new Date().toISOString()
      }
      onMessageSent(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as any)
    }
  }

  return (
    <div className="split-screen-container">
      <div className="pdf-viewer-section">
        <FileViewer pdfUrl={pdfUrl} fileName={pdfFileName} />
      </div>
      
      <div className="chat-section">
        <div className="chat-header">
          <div className="header-content">
            <div className="logo">
              <div className="logo-icon">🤖</div>
              <div>
                <h1>PDF Assistant</h1>
                <p>Ask questions about your uploaded documents</p>
              </div>
            </div>
            <button 
              onClick={onNewDocument}
              className="new-document-btn"
              title="Upload a new document"
            >
              📄 New Document
            </button>
            {/* Test button to verify message rendering */}
            <button 
              onClick={() => {
                const testMessage: Message = {
                  id: Date.now().toString(),
                  role: 'assistant',
                  content: `Test message at ${new Date().toLocaleTimeString()}: If you see this, the message rendering is working!`,
                  createdAt: new Date().toISOString()
                }
                onMessageSent(testMessage)
              }}
              style={{marginLeft: '10px', background: '#ff6b6b', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer'}}
            >
              🐞 Test Message
            </button>
          </div>
        </div>
        
        <div className="messages-container">
          {/* Debug: Show current messages count */}
          <div style={{background: '#3b82f6', padding: '10px', borderRadius: '5px', margin: '10px', color: 'white', fontSize: '12px', textAlign: 'center'}}>
            <strong>DEBUG: Messages count: {messages.length}</strong>
            <br />
            <small>Test: Click 🐞 Test Message button to verify rendering</small>
          </div>
          
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💬</div>
              <h2>Start a conversation</h2>
              <p>Ask anything about your uploaded PDF document</p>
              <div className="suggestions">
                <div className="suggestion">What is this document about?</div>
                <div className="suggestion">Summarize key points</div>
                <div className="suggestion">What are main findings?</div>
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-avatar">
                  {message.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="message-content">
                  {message.role === 'assistant' ? (
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  ) : (
                    <p>{message.content}</p>
                  )}
                  <div className="message-time">
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {loading && (
            <div className="message assistant">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          
          {sources.length > 0 && (
            <div className="sources-panel">
              <div className="sources-header">
                <h3>📚 Sources</h3>
              </div>
              <div className="sources-list">
                {sources.map((source, index) => (
                  <div key={index} className="source-item">
                    <div className="source-title">
                      <strong>{source.fileName}</strong> - Chunk {source.chunkIndex}
                    </div>
                    <div className="source-preview">{source.preview}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="input-form">
          <div className="input-container">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your PDF..."
              disabled={loading}
              className="message-input"
              rows={1}
            />
            <button 
              type="submit" 
              disabled={loading || !input.trim()} 
              className="send-button"
            >
              {loading ? '🔄 Thinking...' : '📤 Send'}
            </button>
          </div>
          <div className="input-hint">
            Press Enter to send, Shift + Enter for new line
          </div>
        </form>
      </div>

      <style>{`
        .split-screen-container {
          display: flex;
          height: 100vh;
          background: #f7f7f8;
        }

        .pdf-viewer-section {
          width: 50%;
          min-width: 0;
        }

        .chat-section {
          width: 50%;
          display: flex;
          flex-direction: column;
          background: #f7f7f8;
        }

        .chat-header {
          background: white;
          border-bottom: 1px solid #e5e5e5;
          padding: 16px 24px;
        }

        .header-content {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .new-document-btn {
          background: #4f46e5;
          color: white;
          border: none;
          padding: 10px 16px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 500;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s;
        }

        .new-document-btn:hover {
          background: #4338ca;
          transform: translateY(-1px);
        }

        .logo-icon {
          font-size: 28px;
        }

        .logo h1 {
          font-size: 18px;
          font-weight: 600;
          color: #2d3748;
          margin: 0;
        }

        .logo p {
          font-size: 14px;
          color: #718096;
          margin: 0;
        }

        .messages-container {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          width: 100%;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: #718096;
        }

        .empty-icon {
          font-size: 64px;
          margin-bottom: 16px;
        }

        .empty-state h2 {
          font-size: 24px;
          font-weight: 600;
          color: #2d3748;
          margin: 0 0 8px 0;
        }

        .empty-state p {
          font-size: 16px;
          margin: 0 0 32px 0;
        }

        .suggestions {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-width: 400px;
          margin: 0 auto;
        }

        .suggestion {
          padding: 12px 16px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 14px;
          color: #4a5568;
        }

        .suggestion:hover {
          background: #f7fafc;
          border-color: #4299e1;
        }

        .message {
          display: flex;
          gap: 16px;
          margin-bottom: 24px;
          max-width: 100%;
        }

        .message.user {
          margin-left: auto;
          flex-direction: row-reverse;
        }

        .message-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          flex-shrink: 0;
        }

        .message.user .message-avatar {
          background: #4299e1;
        }

        .message.assistant .message-avatar {
          background: #48bb78;
        }

        .message-content {
          flex: 1;
          background: white;
          padding: 16px 20px;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .message.user .message-content {
          background: #4299e1;
          color: white;
        }

        .message-content p {
          margin: 0;
          line-height: 1.6;
        }

        .message-content h1, .message-content h2, .message-content h3 {
          margin: 16px 0 8px 0;
        }

        .message-content h1:first-child,
        .message-content h2:first-child,
        .message-content h3:first-child {
          margin-top: 0;
        }

        .message-content ul, .message-content ol {
          margin: 8px 0;
          padding-left: 20px;
        }

        .message-content code {
          background: rgba(0, 0, 0, 0.1);
          padding: 2px 4px;
          border-radius: 4px;
          font-family: monospace;
        }

        .message-content pre {
          background: rgba(0, 0, 0, 0.1);
          padding: 12px;
          border-radius: 8px;
          overflow-x: auto;
          margin: 8px 0;
        }

        .message-time {
          font-size: 12px;
          opacity: 0.7;
          margin-top: 8px;
        }

        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: 8px 0;
        }

        .typing-indicator span {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #718096;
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

        .sources-panel {
          background: white;
          border-top: 1px solid #e5e5e5;
          max-height: 200px;
          overflow-y: auto;
        }

        .sources-header {
          padding: 16px 24px;
          border-bottom: 1px solid #e5e5e5;
        }

        .sources-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #2d3748;
        }

        .sources-list {
          padding: 16px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .source-item {
          background: #f7fafc;
          padding: 12px;
          border-radius: 8px;
          border-left: 4px solid #4299e1;
        }

        .source-title {
          font-weight: 600;
          color: #2d3748;
          font-size: 14px;
          margin-bottom: 4px;
        }

        .source-preview {
          color: #718096;
          font-size: 13px;
          font-style: italic;
        }

        .input-form {
          background: white;
          border-top: 1px solid #e5e5e5;
          padding: 16px 24px;
        }

        .input-container {
          width: 100%;
          display: flex;
          gap: 12px;
          align-items: flex-end;
        }

        .message-input {
          flex: 1;
          padding: 12px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          outline: none;
          font-size: 16px;
          font-family: inherit;
          resize: none;
          min-height: 44px;
          max-height: 200px;
          overflow-y: auto;
        }

        .message-input:focus {
          border-color: #4299e1;
          box-shadow: 0 0 0 3px rgba(66, 153, 225, 0.1);
        }

        .send-button {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: none;
          background: #4299e1;
          color: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .send-button:hover:not(:disabled) {
          background: #3182ce;
        }

        .send-button:disabled {
          background: #cbd5e0;
          cursor: not-allowed;
        }

        .send-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid white;
          border-top: 2px solid transparent;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .input-hint {
          text-align: center;
          font-size: 12px;
          color: #a0aec0;
          margin-top: 8px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .split-screen-container {
            flex-direction: column;
          }

          .pdf-viewer-section,
          .chat-section {
            width: 100%;
            height: 50vh;
          }

          .messages-container {
            padding: 16px;
          }
          
          .input-form {
            padding: 12px 16px;
          }
          
          .message {
            max-width: 100%;
          }
        }
      `}</style>
    </div>
  )
}
