import { pipeline, type FeatureExtractionPipeline } from '@xenova/transformers'

let embedder: FeatureExtractionPipeline | null = null

export async function getEmbedder() {
    if (!embedder) {
        console.log('Loading local embedding model (Xenova/all-MiniLM-L6-v2)...')
        embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')
        console.log('Model loaded successfully')
    }
    return embedder
}

export async function embedText(text: string): Promise<number[]> {
    const model = await getEmbedder()
    const output = await model(text, { pooling: 'mean', normalize: true })
    return Array.from(output.data) as number[]
}

export async function embedMany(texts: string[]): Promise<number[][]> {
    const model = await getEmbedder()
    const results: number[][] = []

    // Process in sequence to avoid memory issues with large batches
    for (const text of texts) {
        const output = await model(text, { pooling: 'mean', normalize: true })
        results.push(Array.from(output.data) as number[])
    }

    return results
}
