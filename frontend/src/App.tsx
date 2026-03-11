import { useState, useEffect } from 'react'
import axios from 'axios'
import { FileUpload } from './components/FileUpload'
import { ChatInterface } from './components/ChatInterface'
import { SessionManager } from './components/SessionManager'
import { apiEndpoints } from './config/env'
import './App.css'

interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
}

interface Session {
  id: string
  name: string
  createdAt: string
  messages: Message[]
}

function App() {
  const [userId] = useState('demo-user') // In production, this would come from auth
  const [currentSessionId, setCurrentSessionId] = useState<string>('')
  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null)

  useEffect(() => {
    if (currentSessionId) {
      fetchMessages()
    }
  }, [currentSessionId])

  const fetchMessages = async () => {
    try {
      const response = await axios.get(`${apiEndpoints.chat}/history/${currentSessionId}`)
      setMessages(response.data.messages)
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    }
  }

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSessionId(sessionId)
  }

  const handleSessionCreate = (session: Session) => {
    setCurrentSession(session)
    setMessages([])
  }

  const handleUploadSuccess = (fileName: string, chunks: number) => {
    showNotification('success', `PDF "${fileName}" processed successfully! ${chunks} chunks created.`)
    fetchMessages()
  }

  const handleUploadError = (error: string) => {
    showNotification('error', error)
  }

  const handleMessageSent = (message: Message) => {
    setMessages([...messages, message])
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <SessionManager
          userId={userId}
          onSessionSelect={handleSessionSelect}
          onSessionCreate={handleSessionCreate}
          currentSessionId={currentSessionId}
        />
      </div>
      
      <div className="main-content">
        {notification && (
          <div className={`notification ${notification.type}`}>
            {notification.message}
          </div>
        )}
        
        {!currentSessionId ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <h1>📄 PDF Chat Assistant</h1>
              <p>Create a session or select an existing one to start chatting with your PDF documents.</p>
              <div className="features">
                <div className="feature-card">
                  <h3>🚀 Quick Start</h3>
                  <p>Choose a session and upload your first PDF to begin</p>
                </div>
                <div className="feature-card">
                  <h3>💬 Smart Q&A</h3>
                  <p>Ask questions and get contextual answers from your documents</p>
                </div>
                <div className="feature-card">
                  <h3>📚 Chat History</h3>
                  <p>All conversations are automatically saved and organized</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="upload-section">
              <h2>📁 Upload PDF</h2>
              <FileUpload
                userId={userId}
                sessionId={currentSessionId}
                onUploadSuccess={handleUploadSuccess}
                onUploadError={handleUploadError}
              />
            </div>
            
            <ChatInterface
              userId={userId}
              sessionId={currentSessionId}
              messages={messages}
              onMessageSent={handleMessageSent}
            />
          </>
        )}
      </div>
    </div>
  )
}

export default App
