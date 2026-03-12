import React, { useState, useEffect } from 'react'

interface PDFViewerProps {
  pdfUrl?: string
  fileName?: string
}

export const PDFViewer: React.FC<PDFViewerProps> = ({ pdfUrl, fileName }) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (pdfUrl) {
      setLoading(false)
      setError(null)
    }
  }, [pdfUrl])

  if (!pdfUrl) {
    return (
      <div className="pdf-viewer-empty">
        <div className="empty-icon">📄</div>
        <h3>No PDF uploaded yet</h3>
        <p>Upload a PDF file to view it here</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="pdf-viewer-error">
        <div className="error-icon">⚠️</div>
        <h3>Failed to load PDF</h3>
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div className="pdf-viewer-container">
      <div className="pdf-viewer-header">
        <h3>📄 {fileName || 'Document'}</h3>
        <div className="pdf-controls">
          <button className="control-button" onClick={() => window.open(pdfUrl, '_blank')}>
            🔗 Open in new tab
          </button>
        </div>
      </div>
      
      <div className="pdf-viewer-content">
        {loading ? (
          <div className="pdf-loading">
            <div className="spinner"></div>
            <p>Loading PDF...</p>
          </div>
        ) : (
          <iframe
            src={pdfUrl}
            className="pdf-iframe"
            title="PDF Viewer"
            onLoad={() => setLoading(false)}
            onError={() => setError('Failed to load PDF document')}
          />
        )}
      </div>

      <style>{`
        .pdf-viewer-container {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          background: #f8f9fa;
          border-right: 1px solid #e5e5e5;
        }

        .pdf-viewer-header {
          background: white;
          padding: 16px 20px;
          border-bottom: 1px solid #e5e5e5;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-shrink: 0;
        }

        .pdf-viewer-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #1f2937;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 70%;
        }

        .pdf-controls {
          display: flex;
          gap: 8px;
        }

        .control-button {
          background: #4f46e5;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 500;
          transition: all 0.2s;
        }

        .control-button:hover {
          background: #4338ca;
        }

        .pdf-viewer-content {
          flex: 1;
          position: relative;
          overflow: hidden;
        }

        .pdf-iframe {
          width: 100%;
          height: 100%;
          border: none;
          background: white;
        }

        .pdf-viewer-empty,
        .pdf-viewer-error {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 40px 20px;
          color: #6b7280;
        }

        .empty-icon,
        .error-icon {
          font-size: 64px;
          margin-bottom: 16px;
        }

        .pdf-viewer-empty h3,
        .pdf-viewer-error h3 {
          margin: 0 0 8px 0;
          font-size: 18px;
          font-weight: 600;
          color: #374151;
        }

        .pdf-viewer-empty p,
        .pdf-viewer-error p {
          margin: 0;
          font-size: 14px;
        }

        .pdf-loading {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
        }

        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e5e7eb;
          border-top: 3px solid #4f46e5;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .pdf-loading p {
          margin: 0;
          color: #6b7280;
          font-size: 14px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
