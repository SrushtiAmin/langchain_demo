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
    
    // Try multiple filename variations to handle space/underscore conversion
    const possibleNames = [
      decodedFileName,
      decodedFileName.replace(/ /g, '_'),  // spaces to underscores
      decodedFileName.replace(/_/g, ' ')   // underscores to spaces
    ]
    
    let filePath = null
    for (const name of possibleNames) {
      const testPath = path.join(uploadsDir, name)
      if (fs.existsSync(testPath)) {
        filePath = testPath
        console.log('File found:', filePath)
        break
      }
    }
    
    if (filePath) {
      // Detect file type and set appropriate content type
      const ext = path.extname(decodedFileName).toLowerCase()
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
      }
      
      res.setHeader('Content-Type', contentType)
      res.setHeader('Content-Disposition', `inline; filename="${decodedFileName}"`)
      
      // Send the file
      res.sendFile(filePath)
    } else {
      console.log('File not found, tried:', possibleNames)
      res.status(404).json({ 
        error: 'File not found',
        message: `File "${decodedFileName}" not found`,
        sessionId,
        fileName: decodedFileName,
        tried: possibleNames
      })
    }
    
  } catch (error) {
    console.error('File serving error:', error)
    res.status(500).json({ error: 'Failed to serve file' })
  }
})

export { router as filesRouter }
