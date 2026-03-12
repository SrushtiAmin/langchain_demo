import express from 'express'
import path from 'path'
import fs from 'fs'

const router = express.Router()

// Serve uploaded files of any type
router.get('/pdf/:sessionId/:fileName', (req, res) => {
  try {
    const { sessionId, fileName } = req.params
    
    // Decode the filename (handles URL encoding)
    const decodedFileName = decodeURIComponent(fileName)
    
    // Look for the file in uploads directory
    const uploadsDir = path.join(process.cwd(), 'uploads')
    
    // First, try to find any file that contains the original name pattern
    const allFiles = fs.readdirSync(uploadsDir)
    
    // Look for files that match our uploaded file pattern
    let filePath = null
    
    // Try exact match first
    for (const file of allFiles) {
      if (file === decodedFileName) {
        filePath = path.join(uploadsDir, file)
        console.log('File found by exact match:', filePath)
        break
      }
    }
    
    // If not found, try pattern matching (handle spaces/underscores)
    if (!filePath) {
      const baseName = decodedFileName.replace(/\.[^/.]+$/, '') // Remove extension
      const extension = decodedFileName.split('.').pop() // Get extension
      
      // Try different variations
      const patterns = [
        `${baseName}.${extension}`,
        `${baseName.replace(/ /g, '_')}.${extension}`,
        `${baseName.replace(/_/g, ' ')}.${extension}`,
        `${baseName.replace(/\s+/g, '_')}.${extension}`, // multiple spaces
        `${baseName.replace(/_/g, ' ')}.${extension}`
      ]
      
      for (const pattern of patterns) {
        for (const file of allFiles) {
          if (file.includes(pattern.split('.')[0]) || file === pattern) {
            filePath = path.join(uploadsDir, file)
            console.log('File found by pattern matching:', filePath, 'pattern:', pattern)
            break
          }
        }
        if (filePath) break
      }
    }
    
    // Last resort: find the most recently uploaded file
    if (!filePath && allFiles.length > 0) {
      const stats = allFiles.map(file => ({
        name: file,
        path: path.join(uploadsDir, file),
        mtime: fs.statSync(path.join(uploadsDir, file)).mtime.getTime()
      }))
      stats.sort((a, b) => b.mtime - a.mtime)
      filePath = stats[0].path
      console.log('Using most recent file:', filePath)
    }
    
    if (filePath && fs.existsSync(filePath)) {
      // Detect file type and set appropriate content type
      const ext = path.extname(filePath).toLowerCase()
      let contentType = 'application/octet-stream' // default
      
      switch (ext) {
        case '.pdf':
          contentType = 'application/pdf'
          break
        case '.csv':
          contentType = 'text/csv'
          break
        case '.txt':
          contentType = 'text/plain'
          break
        case '.sql':
          contentType = 'text/plain'
          break
        case '.doc':
        case '.docx':
          contentType = 'application/msword'
          break
        case '.xls':
        case '.xlsx':
          contentType = 'application/vnd.ms-excel'
          break
        case '.jpg':
        case '.jpeg':
          contentType = 'image/jpeg'
          break
        case '.png':
          contentType = 'image/png'
          break
        case '.js':
          contentType = 'text/javascript'
          break
        case '.py':
          contentType = 'text/x-python'
          break
        case '.java':
          contentType = 'text/x-java-source'
          break
      }
      
      res.setHeader('Content-Type', contentType)
      res.setHeader('Content-Disposition', `inline; filename="${decodedFileName}"`)
      
      // Send the file
      res.sendFile(filePath)
    } else {
      console.log('File not found, available files:', allFiles)
      res.status(404).json({ 
        error: 'File not found',
        message: `File "${decodedFileName}" not found`,
        sessionId,
        fileName: decodedFileName,
        availableFiles: allFiles
      })
    }
    
  } catch (error) {
    console.error('File serving error:', error)
    res.status(500).json({ error: 'Failed to serve file' })
  }
})

export { router as filesRouter }
