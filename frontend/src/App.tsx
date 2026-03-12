import { useState, useEffect } from 'react'
import axios from 'axios'
import { Auth } from './components/Auth'
import { PDFUpload } from './components/PDFUpload'
import { ChatGPTInterface } from './components/ChatGPTInterface'
import './App.css'

interface User {
  id: string
  email: string
  name: string
}

interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [currentSessionId, setCurrentSessionId] = useState<string>('')
  const [messages, setMessages] = useState<Message[]>([])
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  const [currentStep, setCurrentStep] = useState<'auth' | 'upload' | 'chat'>('auth')
  const [uploadedFile, setUploadedFile] = useState<{ name: string, url: string } | null>(null)

  useEffect(() => {
    if (currentSessionId) {
      fetchMessages()
    }
  }, [currentSessionId])

  const handleLogin = async (email: string, password: string) => {
    try {
      const response = await axios.post('/api/users/auth', {
        email,
        password
      })
      
      const user = response.data.user
      setUser(user)
      setCurrentStep('upload')
      showNotification('success', 'Successfully logged in!')
      
      // Store token if available
      if (response.data.token) {
        localStorage.setItem('authToken', response.data.token)
      }
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Login failed')
    }
  }

  const handleSignup = async (email: string, password: string, name: string) => {
    try {
      const response = await axios.post('/api/users/register', {
        email,
        password,
        name
      })
      
      const user = response.data.user
      setUser(user)
      setCurrentStep('upload')
      showNotification('success', 'Account created successfully!')
      
      // Store token if available
      if (response.data.token) {
        localStorage.setItem('authToken', response.data.token)
      }
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Signup failed')
    }
  }

  const handleLogout = () => {
    setUser(null)
    setCurrentSessionId('')
    setMessages([])
    setCurrentStep('auth')
    setUploadedFile(null)
    localStorage.removeItem('authToken')
  }

  const fetchMessages = async () => {
    if (!currentSessionId || !user) return
    try {
      const response = await axios.get(`/api/chat/history/${currentSessionId}`)
      setMessages(response.data.messages)
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    }
  }


  const handleUploadSuccess = (fileName: string, chunks: number, newSessionId: string) => {
    showNotification('success', `PDF "${fileName}" processed successfully! ${chunks} chunks created.`)
    setCurrentSessionId(newSessionId)
    setUploadedFile({ 
      name: fileName, 
      url: `/api/files/pdf/${newSessionId}/${fileName}` 
    })
    setCurrentStep('chat')
    fetchMessages()
  }

  const handleUploadError = (error: string) => {
    showNotification('error', error)
  }

  const handleNewDocument = () => {
    setCurrentSessionId('')
    setMessages([])
    setCurrentStep('upload')
    setUploadedFile(null)
  }

  const handleMessageSent = (message: Message) => {
    setMessages([...messages, message])
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  // Show authentication screen if user is not logged in
  if (!user || currentStep === 'auth') {
    return <Auth onLogin={handleLogin} onSignup={handleSignup} />
  }

  // Show PDF upload screen after login
  if (currentStep === 'upload') {
    return (
      <div className="upload-screen-container">
        <div className="upload-header">
          <div className="header-content">
            <h1>📄 PDF Chat Assistant</h1>
            <div className="user-info">
              <span>Welcome, {user.name}!</span>
              <button onClick={handleLogout} className="logout-button">Logout</button>
            </div>
          </div>
        </div>
        
        <div className="upload-main-content">
          {notification && (
            <div className={`notification ${notification.type}`}>
              {notification.message}
            </div>
          )}
          
          <div className="pdf-upload-section">
            <h2>📄 Upload Document</h2>
            <p>Upload any file to start asking questions about its content</p>
            <PDFUpload
              userId={user.id}
              onUploadSuccess={handleUploadSuccess}
              onUploadError={handleUploadError}
            />
          </div>
        </div>

        <style>{`
          .upload-screen-container {
            width: 100vw;
            height: 100vh;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            display: flex;
            flex-direction: column;
          }

          .upload-header {
            background: white;
            border-bottom: 1px solid #e5e5e5;
            padding: 16px 24px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }

          .header-content {
            max-width: 1200px;
            margin: 0 auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            width: 100%;
          }

          .header-content h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 700;
            color: #1f2937;
          }

          .user-info {
            display: flex;
            align-items: center;
            gap: 16px;
          }

          .user-info span {
            color: #6b7280;
            font-weight: 500;
          }

          .logout-button {
            background: #ef4444;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 500;
            transition: all 0.2s;
          }

          .logout-button:hover {
            background: #dc2626;
          }

          .upload-main-content {
            flex: 1;
            padding: 40px 24px;
            max-width: 1200px;
            margin: 0 auto;
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 32px;
          }

          .notification {
            padding: 16px;
            border-radius: 8px;
            margin-bottom: 20px;
            font-weight: 500;
          }

          .notification.success {
            background: #ecfdf5;
            color: #065f46;
            border: 1px solid #10b981;
          }

          .notification.error {
            background: #fef2f2;
            color: #dc2626;
            border: 1px solid #f87171;
          }

          .pdf-upload-section {
            background: white;
            border-radius: 12px;
            padding: 32px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            text-align: center;
          }

          .pdf-upload-section h2 {
            margin: 0 0 8px 0;
            font-size: 24px;
            font-weight: 600;
            color: #1f2937;
          }

          .pdf-upload-section p {
            margin: 0 0 32px 0;
            font-size: 16px;
            color: #6b7280;
          }
        `}</style>
      </div>
    )
  }

  // Show chat interface
  return (
    <div className="app-container">
      <ChatGPTInterface
        userId={user.id}
        sessionId={currentSessionId}
        messages={messages}
        onMessageSent={handleMessageSent}
        onNewDocument={handleNewDocument}
        pdfUrl={uploadedFile?.url}
        pdfFileName={uploadedFile?.name}
      />
    </div>
  )
}

export default App
