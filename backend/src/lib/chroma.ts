import { ChromaClient, EmbeddingFunction } from 'chromadb'

// Use embedded ChromaDB client (no server needed)
const chromaClient = new ChromaClient()

// Custom embedding function that uses our local embeddings
const embeddingFunction: EmbeddingFunction = {
  generate: async (texts: string[]) => {
    // Import our local embedding function
    const { embedMany } = await import('./embeddings')
    return await embedMany(texts)
  }
}

export { chromaClient, embeddingFunction }
