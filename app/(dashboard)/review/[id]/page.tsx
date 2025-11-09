"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { playHaptic, formatCurrency } from "@/lib/utils"
import { Check, Loader2, Sparkles, ArrowLeft } from "lucide-react"
import type { TaxDocument, DocumentCategory, ExpenseCategory } from "@/lib/supabase/types"

const documentCategories: DocumentCategory[] = ['Invoice', 'Receipt', 'Equipment', 'Contract', 'Banking', 'Other']
const expenseCategories: ExpenseCategory[] = ['Office', 'Equipment', 'Travel', 'Communications', 'Professional', 'Marketing', 'Other']

export default function ReviewPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  const [document, setDocument] = useState<TaxDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [categorizing, setCategorizing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    category: 'Other' as DocumentCategory,
    expense_category: 'Other' as ExpenseCategory,
    vendor: '',
    amount: '',
    date: '',
    description: '',
  })

  useEffect(() => {
    loadDocument()
  }, [params.id])

  const loadDocument = async () => {
    try {
      const { data, error } = await supabase
        .from('tax_documents')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error

      setDocument(data)
      setFormData({
        category: data.category,
        expense_category: data.expense_category || 'Other',
        vendor: data.vendor || '',
        amount: data.amount?.toString() || '',
        date: data.date,
        description: data.description || '',
      })

      // Auto-categorize if not already done
      if (!data.is_verified && data.ocr_text) {
        await categorizewithAI(data.ocr_text)
      }
    } catch (error) {
      console.error('Error loading document:', error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger le document.",
      })
    } finally {
      setLoading(false)
    }
  }

  const categorizeWithAI = async (ocrText: string) => {
    setCategorizing(true)
    playHaptic('light')

    try {
      const response = await fetch('/api/claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ocrText,
          imageUrl: document?.image_url,
        }),
      })

      if (!response.ok) throw new Error('AI categorization failed')

      const categorization = await response.json()

      setFormData({
        category: categorization.category || 'Other',
        expense_category: categorization.expense_category || 'Other',
        vendor: categorization.vendor || '',
        amount: categorization.amount?.toString() || '',
        date: categorization.date || formData.date,
        description: categorization.description || '',
      })

      playHaptic('medium')
      toast({
        title: "Catégorisation terminée !",
        description: "Vérifiez et modifiez si nécessaire.",
      })
    } catch (error) {
      console.error('AI categorization error:', error)
      toast({
        variant: "destructive",
        title: "Erreur IA",
        description: "Veuillez catégoriser manuellement.",
      })
    } finally {
      setCategorizing(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    playHaptic('medium')

    try {
      const { error } = await supabase
        .from('tax_documents')
        .update({
          category: formData.category,
          expense_category: formData.expense_category,
          vendor: formData.vendor || null,
          amount: formData.amount ? parseFloat(formData.amount) : null,
          date: formData.date,
          description: formData.description || null,
          is_verified: true,
        })
        .eq('id', params.id)

      if (error) throw error

      playHaptic('heavy')
      toast({
        title: "Document enregistré !",
        description: "Votre document a été ajouté avec succès.",
      })

      router.push('/documents')
    } catch (error) {
      console.error('Save error:', error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'enregistrer le document.",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!document) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card>
          <CardContent className="p-6">
            <p>Document non trouvé</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.push('/documents')}
          className="haptic-light"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>
        {categorizing && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 animate-pulse" />
            Analyse IA en cours...
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Aperçu du document</CardTitle>
          </CardHeader>
          <CardContent>
            <img
              src={document.image_url}
              alt="Document"
              className="w-full rounded-lg border"
            />
            {document.ocr_text && (
              <div className="mt-4 p-3 bg-muted rounded-lg text-xs">
                <p className="font-medium mb-2">Texte extrait:</p>
                <p className="whitespace-pre-wrap">{document.ocr_text}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Détails du document</CardTitle>
            <CardDescription>
              Vérifiez et modifiez les informations extraites
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category">Catégorie de document</Label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as DocumentCategory })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {documentCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense_category">Catégorie de dépense</Label>
              <select
                id="expense_category"
                value={formData.expense_category}
                onChange={(e) => setFormData({ ...formData, expense_category: e.target.value as ExpenseCategory })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {expenseCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vendor">Fournisseur</Label>
              <Input
                id="vendor"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                placeholder="Nom du fournisseur"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Montant (CAD)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Courte description"
              />
            </div>

            <div className="flex gap-2 pt-4">
              {document.ocr_text && !categorizing && (
                <Button
                  variant="outline"
                  onClick={() => categorizeWithAI(document.ocr_text!)}
                  className="haptic-light"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Re-analyser
                </Button>
              )}
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 haptic-medium"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Enregistrer
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
