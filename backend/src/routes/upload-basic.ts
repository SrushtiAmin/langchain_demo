import express from 'express'
import path from 'path'
import fs from 'fs'
import { prisma } from '../lib/prisma'
import { embedMany } from '../lib/embeddings'
import { chromaClient } from '../lib/chroma'
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdf = require('pdf-parse')

const router = express.Router()

// Test endpoint for vector storage
router.get('/test', (req, res) => {
  console.log('Upload test endpoint hit')
  res.json({ message: 'Upload route is working' })
})

// Test vector storage
router.get('/test-vectors/:sessionId', (req, res) => {
  const { sessionId } = req.params
  const sessionInfo = vectorStore.getSessionInfo(sessionId)
  res.json({
    sessionId,
    ...sessionInfo,
    message: sessionInfo.sessionExists ? `Found ${sessionInfo.documentCount} documents` : 'No documents found'
  })
})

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

// Real vector storage - in-memory database for chunks and embeddings
interface VectorDocument {
  id: string
  sessionId: string
  chunk: string
  embedding: number[]
  metadata: {
    chunkIndex: number
    fileName?: string
  }
}

class VectorStore {
  private documents: VectorDocument[] = []
  private sessionIndex: Map<string, string[]> = new Map()

  // Store documents with embeddings
  async store(chunks: string[], embeddings: number[][], sessionId: string, fileName?: string): Promise<string[]> {
    const vectorIds: string[] = []
    
    for (let i = 0; i < chunks.length; i++) {
      const id = `vector_${sessionId}_${i}`
      const document: VectorDocument = {
        id,
        sessionId,
        chunk: chunks[i],
        embedding: embeddings[i],
        metadata: {
          chunkIndex: i,
          fileName
        }
      }
      
      this.documents.push(document)
      vectorIds.push(id)
    }
    
    // Index session for fast retrieval
    this.sessionIndex.set(sessionId, vectorIds)
    
    console.log(`✅ Stored ${vectorIds.length} real vectors in memory store`)
    return vectorIds
  }

  // Search for similar documents
  async search(queryEmbedding: number[], sessionId: string, topK: number = 5): Promise<VectorDocument[]> {
    const sessionIds = this.sessionIndex.get(sessionId) || []
    const sessionDocuments = this.documents.filter(doc => doc.sessionId === sessionId)
    
    // Calculate cosine similarity
    const similarities = sessionDocuments.map(doc => ({
      document: doc,
      similarity: this.cosineSimilarity(queryEmbedding, doc.embedding)
    }))
    
    // Sort by similarity and return top K
    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK)
      .map(item => item.document)
  }

  // Get all chunks for a session
  async getChunks(sessionId: string): Promise<string[]> {
    const sessionDocuments = this.documents.filter(doc => doc.sessionId === sessionId)
    return sessionDocuments
      .sort((a, b) => a.metadata.chunkIndex - b.metadata.chunkIndex)
      .map(doc => doc.chunk)
  }

  // Calculate cosine similarity
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0
    
    let dotProduct = 0
    let normA = 0
    let normB = 0
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }
    
    normA = Math.sqrt(normA)
    normB = Math.sqrt(normB)
    
    if (normA === 0 || normB === 0) return 0
    return dotProduct / (normA * normB)
  }

  // Get session info
  getSessionInfo(sessionId: string): { documentCount: number; sessionExists: boolean } {
    const documents = this.documents.filter(doc => doc.sessionId === sessionId)
    return {
      documentCount: documents.length,
      sessionExists: documents.length > 0
    }
  }
}

// Global vector store instance
const vectorStore = new VectorStore()

// Export for use in other routes (like chat)
export { vectorStore }

// Real vector storage function
async function storeInChroma(embeddings: number[][], chunks: string[], sessionId: string, fileName?: string): Promise<string[]> {
  try {
    console.log(`🔄 Storing ${embeddings.length} real vectors for session ${sessionId}`)
    
    const vectorIds = await vectorStore.store(chunks, embeddings, sessionId, fileName)
    
    console.log(`✅ Successfully stored ${vectorIds.length} vectors with real embeddings`)
    console.log(`📊 Session ${sessionId} now has ${vectorIds.length} searchable documents`)
    
    return vectorIds
  } catch (error) {
    console.error('❌ Vector storage error:', error)
    throw new Error('Failed to store vectors')
  }
}

// Text extraction function for different file types
async function extractTextFromFile(filePath: string, mimeType: string, originalName: string): Promise<string> {
  try {
    console.log(`Extracting text from ${originalName} (${mimeType})`)
    
    // PDF files
    if (mimeType === 'application/pdf') {
      try {
        const dataBuffer = fs.readFileSync(filePath)
        const data = await pdf(dataBuffer)
        return data.text
      } catch (pdfError) {
        console.error('PDF extraction error:', (pdfError as Error).message)
        // Return placeholder for corrupted PDFs
        return `PDF File: ${originalName}\nType: ${mimeType}\nSize: ${fs.statSync(filePath).size} bytes\n\nError: Unable to extract text from this PDF file. The file may be corrupted or password-protected.\n\nNote: You can still ask questions about the filename and basic file information.`
      }
    }
    
    // Text files
    if (mimeType === 'text/plain' || originalName.endsWith('.txt')) {
      return fs.readFileSync(filePath, 'utf-8')
    }
    
    // Code files (common programming languages)
    const codeExtensions = ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.cs', '.php', '.rb', '.go', '.rs', '.sql', '.html', '.css', '.xml', '.json', '.yaml', '.yml']
    if (codeExtensions.some(ext => originalName.toLowerCase().endsWith(ext))) {
      return fs.readFileSync(filePath, 'utf-8')
    }
    
    // Markdown files
    if (originalName.endsWith('.md')) {
      return fs.readFileSync(filePath, 'utf-8')
    }
    
    // For other file types, return a placeholder
    console.log(`Unsupported file type: ${mimeType}, returning filename as content`)
    return `File: ${originalName}\nType: ${mimeType}\nSize: ${fs.statSync(filePath).size} bytes\n\nNote: This file type cannot be automatically processed for content extraction. You can ask questions about the filename and basic file information.`
    
  } catch (error) {
    console.error('Text extraction error:', error)
    throw new Error(`Failed to extract text from ${originalName}: ${(error as Error).message}`)
  }
}

// Upload endpoint for any file type
router.post('/file', upload.single('pdf'), async (req: any, res: any) => {
  console.log('=== UPLOAD REQUEST RECEIVED ===')
  console.log('Request body:', req.body)
  console.log('Request file:', req.file)
  
  try {
    const { userId, sessionId } = req.body
    const fileName = req.file?.originalname || req.body?.fileName

    if (!userId || !sessionId) {
      console.log('❌ Missing required fields:', { userId, sessionId })
      return res.status(400).json({
        error: 'userId and sessionId are required',
        received: { userId, sessionId, fileName }
      })
    }

    let vectorIds: string[] = []

    // Process any file type
    if (req.file) {
      console.log('📁 File received:', req.file.originalname, 'Type:', req.file.mimetype)
      
      // 1. Extract text based on file type
      const extractedText = await extractTextFromFile(req.file.path, req.file.mimetype, req.file.originalname)
      console.log('Text extracted successfully, length:', extractedText.length)

      // 2. Chunk text
      const chunks = chunkText(extractedText, 1000, 200)
      console.log('Text split into', chunks.length, 'chunks')

      // 3. Create real embeddings locally (No API Key needed)
      console.log('Generating real embeddings locally...')
      const embeddings = await embedMany(chunks)
      console.log('Created', embeddings.length, 'real embeddings')

      // 4. Store in real vector storage
      try {
        vectorIds = await storeInChroma(embeddings, chunks, sessionId, fileName)
      } catch (storageError) {
        console.error('Storage Error:', storageError)
        throw new Error('Failed to store embeddings')
      }

      // 5. Update chat session with vector IDs and filename
      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          vectorIds: vectorIds,
          fileName: fileName
        }
      })

      console.log(`✅ Successfully processed file: ${fileName}`)
      console.log(`📊 Created ${chunks.length} chunks`)
      console.log(`🧠 Generated ${embeddings.length} embeddings`)
      console.log(`💾 Stored ${vectorIds.length} vectors`)
    } else {
      console.log('❌ No file provided')
      return res.status(400).json({
        error: 'No file provided'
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

// Backward compatibility - duplicate the handler for /pdf endpoint
router.post('/pdf', upload.single('pdf'), async (req: any, res: any) => {
  console.log('=== PDF UPLOAD (LEGACY) - PROCESSING ANY FILE TYPE ===')
  console.log('Request body:', req.body)
  console.log('Request file:', req.file)
  
  try {
    const { userId, sessionId } = req.body
    const fileName = req.file?.originalname || req.body?.fileName

    if (!userId || !sessionId) {
      console.log('❌ Missing required fields:', { userId, sessionId })
      return res.status(400).json({
        error: 'userId and sessionId are required',
        received: { userId, sessionId, fileName }
      })
    }

    let vectorIds: string[] = []

    // Process any file type
    if (req.file) {
      console.log('📁 File received:', req.file.originalname, 'Type:', req.file.mimetype)
      
      // 1. Extract text based on file type
      const extractedText = await extractTextFromFile(req.file.path, req.file.mimetype, req.file.originalname)
      console.log('Text extracted successfully, length:', extractedText.length)

      // 2. Chunk text
      const chunks = chunkText(extractedText, 1000, 200)
      console.log('Text split into', chunks.length, 'chunks')

      // 3. Create real embeddings locally (No API Key needed)
      console.log('Generating real embeddings locally...')
      const embeddings = await embedMany(chunks)
      console.log('Created', embeddings.length, 'real embeddings')

      // 4. Store in real vector storage
      try {
        vectorIds = await storeInChroma(embeddings, chunks, sessionId, fileName)
      } catch (storageError) {
        console.error('Storage Error:', storageError)
        throw new Error('Failed to store embeddings')
      }

      // 5. Update chat session with vector IDs and filename
      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          vectorIds: vectorIds,
          fileName: fileName
        }
      })

      console.log(`✅ Successfully processed file: ${fileName}`)
      console.log(`📊 Created ${chunks.length} chunks`)
      console.log(`🧠 Generated ${embeddings.length} embeddings`)
      console.log(`💾 Stored ${vectorIds.length} vectors`)
    } else {
      console.log('❌ No file provided')
      return res.status(400).json({
        error: 'No file provided'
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

