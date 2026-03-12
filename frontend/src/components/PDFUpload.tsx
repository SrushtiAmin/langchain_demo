import React, { useState } from 'react'
import axios from 'axios'

interface PDFUploadProps {
  userId: string
  onUploadSuccess: (fileName: string, chunks: number, newSessionId: string) => void
  onUploadError: (error: string) => void
}

export const PDFUpload: React.FC<PDFUploadProps> = ({
  userId,
  onUploadSuccess,
  onUploadError
}) => {
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<string | null>(null)

  const handleFileUpload = async (file: File) => {
    // Accept any file type - remove PDF restriction
    if (file.size > 10 * 1024 * 1024) {
      onUploadError('File size must be less than 10MB')
      return
    }

    setUploading(true)
    setUploadedFile(file.name)

    try {
      // First create a new session
      const sessionResponse = await axios.post('/api/sessions/create', {
        userId,
        name: `Session ${new Date().toLocaleString()} - ${file.name}`
      })
      
      const newSessionId = sessionResponse.data.session.id

      // Then upload the PDF to the new session
      const formData = new FormData()
      formData.append('pdf', file)
      formData.append('userId', userId)
      formData.append('sessionId', newSessionId)

      const uploadResponse = await axios.post(`/api/upload/pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      onUploadSuccess(uploadResponse.data.fileName, uploadResponse.data.chunks, newSessionId)
    } catch (error: any) {
      onUploadError(error.response?.data?.error || 'Failed to upload file')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  return (
    <div className="pdf-upload-container">
      <div className="upload-header">
        <h2>📄 Upload Document</h2>
        <p>Upload any file to start asking questions about its content</p>
      </div>

      <div
        className={`upload-area ${dragActive ? 'active' : ''} ${uploading ? 'uploading' : ''}`}
        onDragEnter={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setDragActive(false)
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <input
          type="file"
          onChange={handleChange}
          disabled={uploading}
          id="file-input"
          style={{ display: 'none' }}
        />
        <label htmlFor="file-input" style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}>
          {uploading ? (
            <div className="uploading-state">
              <div className="spinner"></div>
              <p>Processing {uploadedFile}...</p>
              <small>Analyzing document content...</small>
            </div>
          ) : (
            <div className="upload-prompt">
              <div className="upload-icon">📁</div>
              <h3>Drop file here</h3>
              <p>or click to browse</p>
              <small>Maximum file size: 10MB • All file types supported</small>
            </div>
          )}
        </label>
      </div>

      {uploadedFile && !uploading && (
        <div className="success-message">
          <div className="success-icon">✅</div>
          <div>
            <strong>{uploadedFile}</strong> uploaded successfully!
          </div>
        </div>
      )}

      <style>{`
        .pdf-upload-container {
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100%;
        }

        .upload-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .upload-header h2 {
          font-size: 24px;
          font-weight: 700;
          color: #1f2937;
          margin: 0 0 8px 0;
        }

        .upload-header p {
          color: #6b7280;
          margin: 0;
          font-size: 16px;
        }

        .upload-area {
          border: 2px dashed #d1d5db;
          border-radius: 12px;
          padding: 60px 40px;
          text-align: center;
          transition: all 0.3s ease;
          background: #f9fafb;
          cursor: pointer;
        }

        .upload-area:hover {
          border-color: #4f46e5;
          background: #f3f4f6;
        }

        .upload-area.active {
          border-color: #4f46e5;
          background: #eef2ff;
        }

        .upload-area.uploading {
          border-color: #10b981;
          background: #ecfdf5;
          cursor: not-allowed;
        }

        .upload-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .upload-prompt h3 {
          font-size: 18px;
          font-weight: 600;
          color: #374151;
          margin: 0 0 8px 0;
        }

        .upload-prompt p {
          color: #6b7280;
          margin: 0 0 8px 0;
          font-size: 14px;
        }

        .upload-prompt small {
          color: #9ca3af;
          font-size: 12px;
        }

        .uploading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #e5e7eb;
          border-top: 4px solid #10b981;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .uploading-state p {
          margin: 0;
          font-weight: 600;
          color: #374151;
        }

        .uploading-state small {
          color: #6b7280;
          font-size: 14px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .success-message {
          margin-top: 20px;
          padding: 16px;
          background: #ecfdf5;
          border: 1px solid #10b981;
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 12px;
          color: #065f46;
        }

        .success-icon {
          font-size: 20px;
        }
      `}</style>
    </div>
  )
}
