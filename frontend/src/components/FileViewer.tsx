import React, { useState, useEffect } from 'react'

interface FileViewerProps {
  pdfUrl?: string
  fileName?: string
}

export const FileViewer: React.FC<FileViewerProps> = ({ pdfUrl, fileName }) => {
  const [fileContent, setFileContent] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (pdfUrl && (fileName?.endsWith('.txt') || fileName?.endsWith('.md') || fileName?.endsWith('.sql') || fileName?.endsWith('.js') || fileName?.endsWith('.py') || fileName?.endsWith('.json') || fileName?.endsWith('.yaml') || fileName?.endsWith('.yml'))) {
      loadFileContent()
    }
  }, [pdfUrl, fileName])

  const loadFileContent = async () => {
    if (!pdfUrl) return
    
    setLoading(true)
    setError(null)
    
    try {
      const response = await fetch(pdfUrl)
      if (!response.ok) {
        throw new Error('Failed to load file')
      }
      const content = await response.text()
      setFileContent(content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load file')
    } finally {
      setLoading(false)
    }
  }

  if (!pdfUrl) {
    return (
      <div className="pdf-viewer-empty">
        <div className="empty-icon">📄</div>
        <h3>No file uploaded yet</h3>
        <p>Upload a file to view it here</p>
      </div>
    )
  }

  // Determine file type
  const isPDF = fileName?.toLowerCase().endsWith('.pdf')
  const isImage = fileName?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i)
  const isText = fileName?.toLowerCase().match(/\.(txt|md|json|yaml|yml|xml|csv)$/i)
  const isCode = fileName?.toLowerCase().match(/\.(js|ts|jsx|tsx|py|java|cpp|c|cs|php|rb|go|rs|sql|html|css|scss)$/i)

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
        {isPDF && (
          <div className="file-preview">
            <iframe
              src={pdfUrl}
              style={{
                width: '100%',
                height: '600px',
                border: '1px solid #ddd',
                borderRadius: '8px'
              }}
              title="PDF Viewer"
            />
          </div>
        )}

        {isImage && (
          <div className="file-preview">
            <img
              src={pdfUrl}
              alt={fileName}
              style={{
                maxWidth: '100%',
                maxHeight: '600px',
                border: '1px solid #ddd',
                borderRadius: '8px'
              }}
            />
          </div>
        )}

        {(isText || isCode) && (
          <div className="file-preview">
            {loading && (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Loading file content...</div>
              </div>
            )}
            
            {error && (
              <div style={{ textAlign: 'center', padding: '20px', color: 'red' }}>
                <div>Error: {error}</div>
                <button 
                  className="view-button" 
                  onClick={() => window.open(pdfUrl, '_blank')}
                  style={{ marginTop: '16px' }}
                >
                  Open File in New Tab
                </button>
              </div>
            )}
            
            {!loading && !error && fileContent && (
              <div className="file-content-display">
                <div className="file-content-header">
                  <span>{fileName}</span>
                  <button 
                    className="copy-button"
                    onClick={() => navigator.clipboard.writeText(fileContent)}
                  >
                    📋 Copy
                  </button>
                </div>
                <pre className="file-content-text">
                  <code>{fileContent}</code>
                </pre>
              </div>
            )}
            
            {!loading && !error && !fileContent && (
              <button 
                className="view-button" 
                onClick={loadFileContent}
              >
                Load File Content
              </button>
            )}
          </div>
        )}

        {!isPDF && !isImage && !isText && !isCode && (
          <div className="file-preview">
            <div className="file-icon">📁</div>
            <h4>File Uploaded</h4>
            <p>{fileName}</p>
            <p className="file-info">File uploaded successfully</p>
            <p className="file-note">
              💡 You can now ask questions about this file
            </p>
            <button 
              className="view-button" 
              onClick={() => window.open(pdfUrl, '_blank')}
            >
              Download/Open File
            </button>
          </div>
        )}
      </div>

      <style>{`
        .file-preview {
          padding: 0;
          background: transparent;
          margin: 0;
          height: 100%;
        }

        .file-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .file-preview h4 {
          margin: 0 0 8px 0;
          color: #1f2937;
        }

        .file-preview p {
          margin: 4px 0;
          color: #6b7280;
        }

        .file-info {
          font-weight: 500;
          color: #059669;
        }

        .file-note {
          background: #e0f2fe;
          padding: 12px;
          border-radius: 6px;
          margin: 16px 0;
          color: #0c4a6e;
          font-size: 14px;
        }

        .view-button {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
          margin-top: 16px;
          transition: background 0.2s;
        }

        .view-button:hover {
          background: #2563eb;
        }

        .file-content-display {
          height: calc(100vh - 200px);
          display: flex;
          flex-direction: column;
        }

        .file-content-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background: #e5e7eb;
          border-radius: 6px 6px 0 0;
          font-size: 14px;
          color: #374151;
          font-weight: 500;
        }

        .copy-button {
          background: #6b7280;
          color: white;
          border: none;
          padding: 4px 8px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .copy-button:hover {
          background: #4b5563;
        }

        .file-content-text {
          background: #1f2937;
          color: #f9fafb;
          padding: 16px;
          border-radius: 0 0 6px 6px;
          overflow: auto;
          flex: 1;
          font-family: 'Courier New', monospace;
          font-size: 13px;
          line-height: 1.4;
          margin: 0;
          white-space: pre-wrap;
          word-wrap: break-word;
        }

        .file-content-text code {
          background: none;
          padding: 0;
        }
      `}</style>
    </div>
  )
}
