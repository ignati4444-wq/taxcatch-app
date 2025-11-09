import { createWorker, Worker } from 'tesseract.js'

let worker: Worker | null = null

export async function initOCR() {
  if (worker) return worker

  worker = await createWorker('fra+eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`)
      }
    },
  })

  return worker
}

export async function processImage(imageData: string): Promise<{
  text: string
  confidence: number
}> {
  try {
    const ocrWorker = await initOCR()

    const { data } = await ocrWorker.recognize(imageData)

    return {
      text: data.text.trim(),
      confidence: data.confidence / 100,
    }
  } catch (error) {
    console.error('OCR error:', error)
    return {
      text: '',
      confidence: 0,
    }
  }
}

export async function cleanupOCR() {
  if (worker) {
    await worker.terminate()
    worker = null
  }
}
