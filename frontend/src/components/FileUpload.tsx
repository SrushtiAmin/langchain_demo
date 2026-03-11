import React, { useState } from 'react'
import axios from 'axios'
import { apiEndpoints } from '../config/env'

interface FileUploadProps {
  userId: string
  sessionId: string
  onUploadSuccess: (fileName: string, chunks: number) => void
  onUploadError: (error: string) => void
}

export const FileUpload: React.FC<FileUploadProps> = ({
  userId,
  sessionId,
  onUploadSuccess,
  onUploadError
}) => {
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  const handleFileUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      onUploadError('Please upload a PDF file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      onUploadError('File size must be less than 10MB')
      return
    }

    setUploading(true)
    const formData = new FormData()
    formData.append('pdf', file)
    formData.append('userId', userId)
    formData.append('sessionId', sessionId)

    try {
      const response = await axios.post(`${apiEndpoints.upload}/pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      onUploadSuccess(response.data.fileName, response.data.chunks)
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
    <div className="file-upload">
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
          accept=".pdf"
          onChange={handleChange}
          disabled={uploading}
          id="file-input"
          style={{ display: 'none' }}
        />
        <label htmlFor="file-input" style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}>
          {uploading ? (
            <div className="uploading-state">
              <div className="spinner"></div>
              <p>Processing PDF...</p>
            </div>
          ) : (
            <div className="upload-prompt">
              <p>📄 Drop PDF file here or click to browse</p>
              <small>Maximum file size: 10MB</small>
            </div>
          )}
        </label>
      </div>
      
      <style jsx>{`
        .file-upload {
          margin: 20px 0;
        }
        
        .upload-area {
          border: 2px dashed #ccc;
          border-radius: 8px;
          padding: 40px;
          text-align: center;
          transition: all 0.3s ease;
          background: #f9f9f9;
        }
        
        .upload-area.active {
          border-color: #007bff;
          background: #e3f2fd;
        }
        
        .upload-area.uploading {
          border-color: #28a745;
          background: #e8f5e8;
        }
        
        .upload-prompt p {
          margin: 0 0 8px 0;
          font-size: 16px;
          color: #666;
        }
        
        .upload-prompt small {
          color: #999;
        }
        
        .uploading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }
        
        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #f3f3f3;
          border-top: 3px solid #007bff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
