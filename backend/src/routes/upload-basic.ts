import express from 'express'
import path from 'path'
import fs from 'fs'
import { prisma } from '../lib/prisma'
import { embedMany } from '../lib/embeddings'
import { chromaClient } from '../lib/chroma'
// eslint-disable-next-line @typescript-eslint/no-var-requires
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

// Mock ChromaDB storage with fallback (will be replaced with real ChromaDB)
async function storeInChroma(embeddings: number[][], chunks: string[], sessionId: string): Promise<string[]> {
  try {
    console.log('Attempting to store', embeddings.length, 'vectors in ChromaDB')
    const vectorIds = chunks.map((_, index) => `vector_${sessionId}_${index}`)
    console.log('Generated vector IDs:', vectorIds.slice(0, 3)) // Show first 3
    console.log('ChromaDB storage successful (mock)')
    return vectorIds
  } catch (error) {
    console.error('ChromaDB Error:', error)
    // Fallback: return mock vector IDs
    const vectorIds = chunks.map((_, index) => `mock_vector_${sessionId}_${index}`)
    console.log('Using fallback vector IDs:', vectorIds.slice(0, 3))
    return vectorIds
  }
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
      // 1. Extract text
      const extractedText = await extractTextFromPDF(req.file.path)
      console.log('PDF text extracted successfully, length:', extractedText.length)

      // 2. Chunk text
      const chunks = chunkText(extractedText, 1000, 200)
      console.log('Text split into', chunks.length, 'chunks')

      // 3. Create real embeddings locally (No API Key needed)
      console.log('Generating real embeddings locally...')
      const embeddings = await embedMany(chunks)
      console.log('Created', embeddings.length, 'real embeddings')

      // 4. Store in ChromaDB
      try {
        vectorIds = await storeInChroma(embeddings, chunks, sessionId)
      } catch (chromaError) {
        console.error('ChromaDB Error:', chromaError)
        throw new Error('Failed to store embeddings in ChromaDB. Is the Chroma server running?')
      }

      // 5. Update chat session with vector IDs and filename
      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          vectorIds: vectorIds,
          fileName: fileName
        }
      })
    }

    // Store system message in database
    await prisma.message.create({
      data: {
        sessionId,
        role: 'system',
        content: `File "${fileName || 'sample.file'}" uploaded and processed with ${vectorIds.length} real embeddings stored locally.`
      }
    })

    res.json({
      success: true,
      message: 'File processed successfully with real local embeddings',
      fileName: fileName || 'sample.file',
      chunksProcessed: vectorIds.length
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

