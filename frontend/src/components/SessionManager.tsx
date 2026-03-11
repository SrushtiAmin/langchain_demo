import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { apiEndpoints } from '../config/env'

interface Session {
  id: string
  name: string
  createdAt: string
  messages: {
    id: string
    content: string
    createdAt: string
  }[]
}

interface SessionManagerProps {
  userId: string
  onSessionSelect: (sessionId: string) => void
  onSessionCreate: (session: Session) => void
  currentSessionId: string | null
}

export const SessionManager: React.FC<SessionManagerProps> = ({
  userId,
  onSessionSelect,
  onSessionCreate,
  currentSessionId
}) => {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newSessionName, setNewSessionName] = useState('')

  useEffect(() => {
    fetchSessions()
  }, [userId])

  const fetchSessions = async () => {
    try {
      const response = await axios.get(`${apiEndpoints.sessions}/${userId}`)
      setSessions(response.data.sessions)
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const createSession = async () => {
    if (!newSessionName.trim()) return

    setCreating(true)
    try {
      const response = await axios.post(`${apiEndpoints.sessions}/create`, {
        userId,
        name: `Session ${new Date().toLocaleString()}`
      })
      const newSession = response.data.session
      setSessions([newSession, ...sessions])
      onSessionCreate(newSession)
      setNewSessionName('')
      setShowCreateForm(false)
      onSessionSelect(newSession.id)
    } catch (error) {
      console.error('Failed to create session:', error)
    } finally {
      setCreating(false)
    }
  }

  const deleteSession = async (sessionId: string) => {
    try {
      await axios.delete(`${apiEndpoints.sessions}/${sessionId}`)
      setSessions(sessions.filter(s => s.id !== sessionId))
      if (currentSessionId === sessionId) {
        const remainingSessions = sessions.filter(s => s.id !== sessionId)
        onSessionSelect(remainingSessions.length > 0 ? remainingSessions[0].id : '')
      }
    } catch (error) {
      console.error('Failed to delete session:', error)
    }
  }

  if (loading) {
    return (
      <div className="session-manager">
        <div className="loading">Loading sessions...</div>
      </div>
    )
  }

  return (
    <div className="session-manager">
      <div className="session-header">
        <h3>Chat Sessions</h3>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="create-button"
        >
          + New Session
        </button>
      </div>

      {showCreateForm && (
        <div className="create-form">
          <input
            type="text"
            value={newSessionName}
            onChange={(e) => setNewSessionName(e.target.value)}
            placeholder="Session name..."
            onKeyPress={(e) => e.key === 'Enter' && createSession()}
            className="session-input"
          />
          <div className="create-actions">
            <button
              onClick={createSession}
              disabled={creating || !newSessionName.trim()}
              className="confirm-button"
            >
              {creating ? 'Creating...' : 'Create'}
            </button>
            <button
              onClick={() => {
                setShowCreateForm(false)
                setNewSessionName('')
              }}
              className="cancel-button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="sessions-list">
        {sessions.length === 0 ? (
          <div className="no-sessions">No sessions yet. Create your first session!</div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              className={`session-item ${currentSessionId === session.id ? 'active' : ''}`}
              onClick={() => onSessionSelect(session.id)}
            >
              <div className="session-info">
                <div className="session-name">{session.name}</div>
                <div className="session-meta">
                  {new Date(session.createdAt).toLocaleDateString()}
                  {session.messages.length > 0 && (
                    <span className="message-count">
                      {session.messages.length} messages
                    </span>
                  )}
                </div>
                {session.messages.length > 0 && (
                  <div className="last-message">
                    {session.messages[0].content.substring(0, 50)}...
                  </div>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (confirm('Delete this session?')) {
                    deleteSession(session.id)
                  }
                }}
                className="delete-button"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .session-manager {
          width: 300px;
          background: white;
          border-right: 1px solid #e0e0e0;
          height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .session-header {
          padding: 20px;
          border-bottom: 1px solid #e0e0e0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .session-header h3 {
          margin: 0;
          color: #333;
        }

        .create-button {
          background: #007bff;
          color: white;
          border: none;
          padding: 8px 12px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
        }

        .create-button:hover {
          background: #0056b3;
        }

        .create-form {
          padding: 16px 20px;
          border-bottom: 1px solid #e0e0e0;
        }

        .session-input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #ccc;
          border-radius: 4px;
          margin-bottom: 12px;
          font-size: 14px;
        }

        .create-actions {
          display: flex;
          gap: 8px;
        }

        .confirm-button, .cancel-button {
          padding: 6px 12px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        }

        .confirm-button {
          background: #28a745;
          color: white;
        }

        .confirm-button:hover:not(:disabled) {
          background: #218838;
        }

        .confirm-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .cancel-button {
          background: #6c757d;
          color: white;
        }

        .cancel-button:hover {
          background: #5a6268;
        }

        .sessions-list {
          flex: 1;
          overflow-y: auto;
          padding: 10px;
        }

        .no-sessions {
          text-align: center;
          color: #666;
          padding: 40px 20px;
          font-style: italic;
        }

        .session-item {
          padding: 12px 16px;
          border-radius: 8px;
          cursor: pointer;
          margin-bottom: 8px;
          border: 1px solid transparent;
          transition: all 0.2s ease;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .session-item:hover {
          background: #f8f9fa;
          border-color: #e0e0e0;
        }

        .session-item.active {
          background: #e3f2fd;
          border-color: #007bff;
        }

        .session-info {
          flex: 1;
          min-width: 0;
        }

        .session-name {
          font-weight: 600;
          color: #333;
          margin-bottom: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .session-meta {
          font-size: 12px;
          color: #666;
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .message-count {
          background: #007bff;
          color: white;
          padding: 2px 6px;
          border-radius: 10px;
          font-size: 10px;
        }

        .last-message {
          font-size: 13px;
          color: #666;
          margin-top: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-style: italic;
        }

        .delete-button {
          background: #dc3545;
          color: white;
          border: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          cursor: pointer;
          font-size: 16px;
          line-height: 1;
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .session-item:hover .delete-button {
          opacity: 1;
        }

        .delete-button:hover {
          background: #c82333;
        }

        .loading {
          text-align: center;
          padding: 40px;
          color: #666;
        }
      `}</style>
    </div>
  )
}
