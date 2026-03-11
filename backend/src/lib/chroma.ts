import { ChromaClient } from 'chromadb'

const chromaClient = new ChromaClient({
  path: `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || '8000'}`
})

export { chromaClient }
