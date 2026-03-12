import React, { useState } from 'react'
import axios from 'axios'
import { apiEndpoints } from '../config/env'

interface LoginProps {
  onLogin: (userId: string) => void
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    setError('')

    try {
      // Mock login - generate user ID from email
      const userId = email.toLowerCase().replace(/[^a-z0-9]/g, '_')
      onLogin(userId)
    } catch (err) {
      setError('Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>📄 PDF Chat Assistant</h1>
        <p>Sign in to start chatting with your PDF documents</p>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>
          
          {error && <div className="error-message">{error}</div>}
          
          <button type="submit" disabled={loading} className="login-button">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        <p className="demo-note">
          Demo: Enter any email to continue
        </p>
      </div>
    </div>
  )
}
