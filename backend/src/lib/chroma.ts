import { ChromaClient } from 'chromadb'

// Use in-memory ChromaDB with proper configuration
const chromaClient = new ChromaClient({
  path: "http://localhost:8000"
})

export { chromaClient }
