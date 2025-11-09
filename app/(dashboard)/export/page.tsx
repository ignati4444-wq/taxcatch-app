"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { playHaptic, formatCurrency } from "@/lib/utils"
import { Download, Loader2, Share2, FileSpreadsheet, Archive } from "lucide-react"
import JSZip from "jszip"

const TAX_YEARS = [2021, 2022, 2023, 2024]

export default function ExportPage() {
  const { toast } = useToast()
  const supabase = createClient()

  const [exporting, setExporting] = useState(false)
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())

  const generateCSV = (documents: any[]) => {
    const headers = ['Date', 'Catégorie', 'Type de dépense', 'Fournisseur', 'Montant', 'Description', 'Vérifié']
    const rows = documents.map(doc => [
      doc.date,
      doc.category,
      doc.expense_category || '',
      doc.vendor || '',
      doc.amount || '0',
      doc.description || '',
      doc.is_verified ? 'Oui' : 'Non'
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    return csvContent
  }

  const generateSummaryCSV = (documents: any[]) => {
    const totalExpenses = documents.reduce((sum, doc) => sum + (doc.amount || 0), 0)
    const byCategory = documents.reduce((acc, doc) => {
      const cat = doc.expense_category || 'Other'
      acc[cat] = (acc[cat] || 0) + (doc.amount || 0)
      return acc
    }, {} as Record<string, number>)

    const headers = ['Catégorie', 'Montant Total']
    const rows = Object.entries(byCategory).map(([cat, amount]) => [cat, amount.toFixed(2)])
    rows.push(['TOTAL', totalExpenses.toFixed(2)])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    return csvContent
  }

  const handleExport = async () => {
    setExporting(true)
    playHaptic('medium')

    try {
      const { data: documents, error } = await supabase
        .from('tax_documents')
        .select('*')
        .eq('tax_year', selectedYear)
        .order('date', { ascending: true })

      if (error) throw error

      if (!documents || documents.length === 0) {
        toast({
          variant: "destructive",
          title: "Aucun document",
          description: `Aucun document trouvé pour l'année ${selectedYear}.`,
        })
        return
      }

      const zip = new JSZip()

      // Add CSV files
      zip.file(`taxcatch_${selectedYear}_documents.csv`, generateCSV(documents))
      zip.file(`taxcatch_${selectedYear}_summary.csv`, generateSummaryCSV(documents))

      // Download images and add to ZIP
      const imagesFolder = zip.folder('images')
      if (imagesFolder) {
        for (let i = 0; i < documents.length; i++) {
          const doc = documents[i]
          try {
            const response = await fetch(doc.image_url)
            const blob = await response.blob()
            const fileName = `${doc.date}_${doc.vendor || doc.category}_${i + 1}.jpg`
            imagesFolder.file(fileName, blob)
          } catch (error) {
            console.error(`Failed to download image for document ${doc.id}`, error)
          }
        }
      }

      // Generate and download ZIP
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `TaxCatch_${selectedYear}_Export.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      playHaptic('heavy')
      toast({
        title: "Export réussi !",
        description: `${documents.length} documents exportés.`,
      })

    } catch (error) {
      console.error('Export error:', error)
      playHaptic('heavy')
      toast({
        variant: "destructive",
        title: "Erreur d'export",
        description: "Impossible d'exporter les documents.",
      })
    } finally {
      setExporting(false)
    }
  }

  const handleShare = async () => {
    setExporting(true)
    playHaptic('medium')

    try {
      const { data: documents, error } = await supabase
        .from('tax_documents')
        .select('*')
        .eq('tax_year', selectedYear)
        .order('date', { ascending: true })

      if (error) throw error

      if (!documents || documents.length === 0) {
        toast({
          variant: "destructive",
          title: "Aucun document",
          description: `Aucun document trouvé pour l'année ${selectedYear}.`,
        })
        return
      }

      const zip = new JSZip()
      zip.file(`taxcatch_${selectedYear}_documents.csv`, generateCSV(documents))
      zip.file(`taxcatch_${selectedYear}_summary.csv`, generateSummaryCSV(documents))

      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const file = new File([zipBlob], `TaxCatch_${selectedYear}.zip`, { type: 'application/zip' })

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `TaxCatch ${selectedYear}`,
          text: `Documents fiscaux pour l'année ${selectedYear}`,
        })

        playHaptic('heavy')
        toast({
          title: "Partage réussi !",
          description: "Documents partagés avec succès.",
        })
      } else {
        throw new Error('Web Share API not supported')
      }

    } catch (error) {
      console.error('Share error:', error)
      // Fallback to download
      handleExport()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] p-4 space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Exporter les documents</h1>
        <p className="text-sm text-muted-foreground">
          Téléchargez vos documents et rapports fiscaux
        </p>
      </div>

      {/* Year Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Sélectionnez l&apos;année fiscale</label>
        <div className="flex gap-2 flex-wrap">
          {TAX_YEARS.map(year => (
            <Button
              key={year}
              variant={selectedYear === year ? "default" : "outline"}
              onClick={() => {
                playHaptic('light')
                setSelectedYear(year)
              }}
              className="haptic-light"
            >
              {year}
            </Button>
          ))}
        </div>
      </div>

      {/* Export Options */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <Archive className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <CardTitle>Archive complète</CardTitle>
                <CardDescription>
                  Fichier ZIP avec images et CSV
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Téléchargez toutes vos images de documents et les rapports CSV détaillés pour l&apos;année {selectedYear}.
            </p>
            <Button
              onClick={handleExport}
              disabled={exporting}
              className="w-full haptic-medium"
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Export en cours...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-5 w-5" />
                  Télécharger ZIP
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-500/10 rounded-lg">
                <Share2 className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <CardTitle>Partage rapide</CardTitle>
                <CardDescription>
                  Partagez avec votre comptable
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Utilisez le partage natif de votre appareil pour envoyer rapidement vos documents par courriel ou autre application.
            </p>
            <Button
              onClick={handleShare}
              disabled={exporting}
              variant="outline"
              className="w-full haptic-medium"
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Préparation...
                </>
              ) : (
                <>
                  <Share2 className="mr-2 h-5 w-5" />
                  Partager
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* What's Included */}
      <Card>
        <CardHeader>
          <CardTitle>Contenu de l&apos;export</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <div className="p-1.5 bg-blue-500/10 rounded-lg mt-0.5">
                <FileSpreadsheet className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Documents détaillés (CSV)</p>
                <p className="text-xs text-muted-foreground">
                  Liste complète avec dates, montants, catégories et descriptions
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="p-1.5 bg-green-500/10 rounded-lg mt-0.5">
                <FileSpreadsheet className="h-4 w-4 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Résumé par catégorie (CSV)</p>
                <p className="text-xs text-muted-foreground">
                  Totaux par catégorie de dépense pour faciliter la déclaration
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="p-1.5 bg-purple-500/10 rounded-lg mt-0.5">
                <Archive className="h-4 w-4 text-purple-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Images des documents</p>
                <p className="text-xs text-muted-foreground">
                  Toutes vos images organisées et nommées par date et fournisseur
                </p>
              </div>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
