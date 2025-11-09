import { createClient } from '@/lib/supabase/client'
import type { PendingUpload } from './supabase/types'

const PENDING_UPLOADS_KEY = 'pending-uploads'

export function getPendingUploads(): PendingUpload[] {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(PENDING_UPLOADS_KEY)
  return stored ? JSON.parse(stored) : []
}

export function addPendingUpload(upload: PendingUpload) {
  const pending = getPendingUploads()
  pending.push(upload)
  localStorage.setItem(PENDING_UPLOADS_KEY, JSON.stringify(pending))
}

export function removePendingUpload(id: string) {
  const pending = getPendingUploads()
  const filtered = pending.filter(u => u.id !== id)
  localStorage.setItem(PENDING_UPLOADS_KEY, JSON.stringify(filtered))
}

export async function syncPendingUploads(): Promise<{
  success: number
  failed: number
}> {
  const supabase = createClient()
  const pending = getPendingUploads()

  let success = 0
  let failed = 0

  for (const upload of pending) {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Upload image
      const fileName = `${user.id}/${Date.now()}.jpg`
      const blob = await fetch(upload.image_data).then(r => r.blob())

      const { error: uploadError } = await supabase.storage
        .from('tax-documents')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
        })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('tax-documents')
        .getPublicUrl(fileName)

      // Create document record
      const now = new Date()
      const { error: insertError } = await supabase
        .from('tax_documents')
        .insert({
          user_id: user.id,
          image_url: publicUrl,
          category: upload.metadata.category || 'Other',
          vendor: upload.metadata.vendor || null,
          amount: upload.metadata.amount || null,
          date: upload.metadata.date || now.toISOString().split('T')[0],
          tax_year: now.getFullYear(),
          is_verified: false,
        })

      if (insertError) throw insertError

      removePendingUpload(upload.id)
      success++
    } catch (error) {
      console.error('Failed to sync upload:', upload.id, error)
      failed++
    }
  }

  return { success, failed }
}

// Auto-sync when coming back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    syncPendingUploads().then(({ success, failed }) => {
      if (success > 0) {
        console.log(`Synced ${success} pending uploads`)
      }
      if (failed > 0) {
        console.error(`Failed to sync ${failed} uploads`)
      }
    })
  })
}
