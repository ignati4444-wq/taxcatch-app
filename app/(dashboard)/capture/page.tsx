"use client"

import { useRef, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Camera, FlipHorizontal, X, Check, Loader2, Zap } from "lucide-react"
import { playHaptic } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { processImage } from "@/lib/ocr"
import { createClient } from "@/lib/supabase/client"

export default function CapturePage() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment')
  const [cameraError, setCameraError] = useState(false)
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
    }
  }, [facingMode])

  const startCamera = async () => {
    try {
      setCameraError(false)
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (error) {
      console.error('Camera error:', error)
      setCameraError(true)
      toast({
        variant: "destructive",
        title: "Erreur de caméra",
        description: "Impossible d'accéder à la caméra. Vérifiez les permissions.",
      })
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return

    playHaptic('medium')

    const canvas = canvasRef.current
    const video = videoRef.current

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const imageData = canvas.toDataURL('image/jpeg', 0.9)
      setCapturedImage(imageData)
      stopCamera()

      // Flash effect
      const flash = document.createElement('div')
      flash.className = 'captured-flash fixed inset-0 pointer-events-none z-50'
      document.body.appendChild(flash)
      setTimeout(() => flash.remove(), 300)
    }
  }

  const retake = () => {
    playHaptic('light')
    setCapturedImage(null)
    startCamera()
  }

  const switchCamera = () => {
    playHaptic('light')
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user')
  }

  const processAndSave = async () => {
    if (!capturedImage) return

    setProcessing(true)
    playHaptic('medium')

    try {
      // Process image with OCR
      const { text, confidence } = await processImage(capturedImage)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Upload image to Supabase Storage
      const fileName = `${user.id}/${Date.now()}.jpg`
      const blob = await fetch(capturedImage).then(r => r.blob())

      const { error: uploadError } = await supabase.storage
        .from('tax-documents')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
        })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('tax-documents')
        .getPublicUrl(fileName)

      // Create document record (will be categorized by AI)
      const now = new Date()
      const { data: document, error: insertError } = await supabase
        .from('tax_documents')
        .insert({
          user_id: user.id,
          image_url: publicUrl,
          ocr_text: text,
          confidence: confidence,
          date: now.toISOString().split('T')[0],
          tax_year: now.getFullYear(),
          category: 'Other', // Will be updated by AI
          is_verified: false,
        })
        .select()
        .single()

      if (insertError) throw insertError

      playHaptic('heavy')
      toast({
        title: "Document capturé !",
        description: "Traitement en cours...",
      })

      // Navigate to review page for AI categorization
      router.push(`/review/${document.id}`)

    } catch (error) {
      console.error('Processing error:', error)
      playHaptic('heavy')
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de traiter le document. Réessayez.",
      })

      // Save to offline queue if network error
      if (!navigator.onLine) {
        const pendingUploads = JSON.parse(localStorage.getItem('pending-uploads') || '[]')
        pendingUploads.push({
          id: Date.now().toString(),
          image_data: capturedImage,
          metadata: {},
          created_at: Date.now(),
        })
        localStorage.setItem('pending-uploads', JSON.stringify(pendingUploads))

        toast({
          title: "Enregistré hors ligne",
          description: "Le document sera synchronisé automatiquement.",
        })

        router.push('/documents')
      }
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex flex-col">
      <div className="flex-1 flex flex-col p-4 gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Capturer un document</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/documents')}
            className="haptic-light"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardContent className="flex-1 p-0 relative flex items-center justify-center bg-black">
            {!capturedImage ? (
              <>
                {!cameraError && (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="camera-overlay border-2 border-white/50 rounded-lg m-8" />
                  </>
                )}
                {cameraError && (
                  <div className="text-white text-center p-8">
                    <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">Caméra non disponible</p>
                    <p className="text-sm text-white/70 mt-2">
                      Vérifiez les permissions de votre navigateur
                    </p>
                  </div>
                )}
              </>
            ) : (
              <img
                src={capturedImage}
                alt="Captured"
                className="w-full h-full object-contain"
              />
            )}
          </CardContent>
        </Card>

        {!capturedImage ? (
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={switchCamera}
              className="haptic-light"
            >
              <FlipHorizontal className="h-5 w-5" />
            </Button>
            <Button
              size="lg"
              onClick={capturePhoto}
              disabled={cameraError}
              className="flex-1 haptic-medium"
            >
              <Camera className="mr-2 h-5 w-5" />
              Capturer
            </Button>
          </div>
        ) : (
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={retake}
              disabled={processing}
              className="flex-1 haptic-light"
            >
              <X className="mr-2 h-5 w-5" />
              Reprendre
            </Button>
            <Button
              size="lg"
              onClick={processAndSave}
              disabled={processing}
              className="flex-1 haptic-medium bg-green-600 hover:bg-green-700"
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Traitement...
                </>
              ) : (
                <>
                  <Zap className="mr-2 h-5 w-5" />
                  Analyser avec IA
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
