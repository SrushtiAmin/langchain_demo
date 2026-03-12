import express from 'express'
import path from 'path'
import fs from 'fs'
import { prisma } from '../lib/prisma'
const pdf = require('pdf-parse')

const router = express.Router()

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure multer for file uploads
const upload = require('multer')({
  storage: require('multer').diskStorage({
    destination: (req: any, file: any, cb: any) => {
      cb(null, uploadsDir)
    },
    filename: (req: any, file: any, cb: any) => {
      // Keep original name but ensure it's safe - replace spaces with underscores
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_')
      cb(null, safeName)
    }
  })
})

// Text chunking function
function chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  const chunks: string[] = []
  
  for (let i = 0; i < text.length; i += chunkSize - overlap) {
    const chunk = text.substring(i, i + chunkSize)
    if (chunk.trim().length > 0) {
      chunks.push(chunk.trim())
    }
  }
  
  return chunks
}

// Mock embedding function (will be replaced with real embeddings)
async function embedChunks(chunks: string[]): Promise<number[][]> {
  // TODO: Replace with real OpenAI/embeddings
  console.log('Mock embedding for', chunks.length, 'chunks')
  return chunks.map(() => [0.1, 0.2, 0.3]) // Mock 3D vectors
}

// Mock ChromaDB storage (will be replaced with real ChromaDB)
async function storeInChroma(embeddings: number[][], chunks: string[], sessionId: string): Promise<string[]> {
  // TODO: Replace with real ChromaDB storage
  console.log('Mock storing', embeddings.length, 'vectors in ChromaDB')
  const vectorIds = chunks.map((_, index) => `vector_${sessionId}_${index}`)
  console.log('Generated vector IDs:', vectorIds.slice(0, 3)) // Show first 3
  return vectorIds
}

// PDF text extraction function
async function extractTextFromPDF(filePath: string): Promise<string> {
  try {
    const dataBuffer = fs.readFileSync(filePath)
    const data = await pdf(dataBuffer)
    return data.text
  } catch (error) {
    console.error('PDF extraction error:', error)
    throw new Error('Failed to extract text from PDF')
  }
}

// Upload endpoint with direct processing
router.post('/pdf', upload.single('pdf'), async (req: any, res: any) => {
  try {
    console.log('Request body:', req.body)
    console.log('Request file:', req.file)
    
    const { userId, sessionId } = req.body
    const fileName = req.file?.originalname || req.body?.fileName
    
    if (!userId || !sessionId) {
      return res.status(400).json({ 
        error: 'userId and sessionId are required',
        received: { userId, sessionId, fileName }
      })
    }

    let vectorIds: string[] = []
    
    // Process PDF file directly
    if (req.file && req.file.mimetype === 'application/pdf') {
      try {
        // 1. Extract text
        const extractedText = await extractTextFromPDF(req.file.path)
        console.log('PDF text extracted successfully, length:', extractedText.length)
        
        // 2. Chunk text
        const chunks = chunkText(extractedText, 1000, 200)
        console.log('Text split into', chunks.length, 'chunks')
        
        // 3. Create embeddings
        const embeddings = await embedChunks(chunks)
        console.log('Created', embeddings.length, 'embeddings')
        
        // 4. Store in ChromaDB
        vectorIds = await storeInChroma(embeddings, chunks, sessionId)
        console.log('Stored vectors with IDs:', vectorIds.length)
        
        // 5. Update chat session with vector IDs and filename
        await prisma.chatSession.update({
          where: { id: sessionId },
          data: {
            vectorIds: vectorIds,
            fileName: fileName
          }
        })
        
      } catch (error) {
        console.error('PDF processing error:', error)
        return res.status(500).json({ 
          error: 'Failed to process PDF file',
          details: error instanceof Error ? error.message : String(error)
        })
      }
    }
    
    // Store file info in database
    await prisma.message.create({
      data: {
        sessionId,
        role: 'system',
        content: `File "${fileName || 'sample.file'}" uploaded and processed. Created ${vectorIds.length} vector embeddings.`
      }
    })

    res.json({
      success: true,
      message: 'File processed successfully',
      fileName: fileName || 'sample.file',
      filePath: req.file?.path,
      chunksProcessed: vectorIds.length,
      vectorIds: vectorIds.slice(0, 5) // Return first 5 vector IDs as preview
    })

  } catch (error) {
    console.error('File processing error:', error)
    res.status(500).json({ 
      error: 'Failed to process file',
      details: error instanceof Error ? error.message : String(error)
    })
  }
})

export { router as uploadRouter }
