import express from 'express'
import * as multer from 'multer'
import * as pdfParse from 'pdf-parse'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '../lib/prisma'
import { chromaClient } from '../lib/chroma'
import { embeddings, textSplitter } from '../lib/langchain'

const router = express.Router()

// Configure multer for PDF uploads
const storage = multer.memoryStorage()
const upload = multer({ 
  storage,
  fileFilter: (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true)
    } else {
      cb(new Error('Only PDF files are allowed'))
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
})

// Upload and process PDF
router.post('/pdf', upload.single('pdf'), async (req: Request & { file?: Express.Multer.File }, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' })
    }

    const { userId, sessionId } = req.body
    if (!userId || !sessionId) {
      return res.status(400).json({ error: 'userId and sessionId are required' })
    }

    // Extract text from PDF
    const pdfBuffer = req.file.buffer
    const pdfData = await pdfParse(pdfBuffer)
    const text = pdfData.text

    if (!text.trim()) {
      return res.status(400).json({ error: 'PDF contains no readable text' })
    }

    // Split text into chunks
    const chunks = await textSplitter.splitText(text)

    // Generate embeddings for chunks
    const embeddingPromises = chunks.map((chunk: string) => embeddings.embedQuery(chunk))
    const embeddingResults = await Promise.all(embeddingPromises)

    // Store in ChromaDB
    const collection = await chromaClient.getOrCreateCollection({
      name: `pdf_${sessionId}`,
      metadata: { userId, sessionId }
    })

    const documents = chunks.map((chunk: string, index: number) => ({
      id: `${sessionId}_${index}`,
      document: chunk,
      metadata: { 
        userId, 
        sessionId, 
        chunkIndex: index,
        fileName: req.file!.originalname
      }
    }))

    await collection.add({
      ids: documents.map(doc => doc.id),
      documents: documents.map(doc => doc.document),
      embeddings: embeddingResults,
      metadatas: documents.map(doc => doc.metadata)
    })

    // Store file info in database
    await prisma.message.create({
      data: {
        sessionId,
        role: 'system',
        content: `PDF "${req.file.originalname}" uploaded and processed. ${chunks.length} chunks created.`
      }
    })

    res.json({
      success: true,
      message: 'PDF processed successfully',
      chunks: chunks.length,
      fileName: req.file.originalname
    })

  } catch (error) {
    console.error('PDF processing error:', error)
    res.status(500).json({ error: 'Failed to process PDF' })
  }
})

export { router as uploadRouter }
