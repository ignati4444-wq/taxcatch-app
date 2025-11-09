"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { playHaptic, formatCurrency, formatDate } from "@/lib/utils"
import { FileText, Filter, Camera, Calendar, DollarSign, Package, LogOut, TrendingUp } from "lucide-react"
import type { TaxDocument } from "@/lib/supabase/types"
import Link from "next/link"

const TAX_YEARS = [2021, 2022, 2023, 2024]

export default function DocumentsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  const [documents, setDocuments] = useState<TaxDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    pending: 0,
    totalAmount: 0,
  })

  useEffect(() => {
    loadDocuments()
  }, [selectedYear])

  const loadDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('tax_documents')
        .select('*')
        .eq('tax_year', selectedYear)
        .order('date', { ascending: false })

      if (error) throw error

      setDocuments(data || [])

      // Calculate stats
      const verified = data?.filter(d => d.is_verified).length || 0
      const total = data?.length || 0
      const totalAmount = data?.reduce((sum, d) => sum + (d.amount || 0), 0) || 0

      setStats({
        total,
        verified,
        pending: total - verified,
        totalAmount,
      })
    } catch (error) {
      console.error('Error loading documents:', error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger les documents.",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    playHaptic('light')
    await supabase.auth.signOut()
    router.push('/login')
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      Invoice: 'bg-blue-500',
      Receipt: 'bg-green-500',
      Equipment: 'bg-purple-500',
      Contract: 'bg-orange-500',
      Banking: 'bg-pink-500',
      Other: 'bg-gray-500',
    }
    return colors[category] || 'bg-gray-500'
  }

  const getProgressPercentage = () => {
    if (stats.total === 0) return 0
    return Math.round((stats.verified / stats.total) * 100)
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mes Documents</h1>
          <p className="text-sm text-muted-foreground">
            Année fiscale {selectedYear}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          className="haptic-light"
        >
          <LogOut className="h-5 w-5" />
        </Button>
      </div>

      {/* Year Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {TAX_YEARS.map(year => (
          <Button
            key={year}
            variant={selectedYear === year ? "default" : "outline"}
            size="sm"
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

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <FileText className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Documents</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Package className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.verified}</p>
                <p className="text-xs text-muted-foreground">Vérifiés</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Calendar className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">En attente</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <DollarSign className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-xl font-bold">{formatCurrency(stats.totalAmount)}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      {stats.total > 0 && (
        <Card className="border-green-500/20 bg-green-500/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Progression</p>
                  <p className="text-sm font-bold">{getProgressPercentage()}%</p>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${getProgressPercentage()}%` }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents List */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">Chargement...</p>
            </CardContent>
          </Card>
        ) : documents.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center space-y-4">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
              <div>
                <p className="font-medium">Aucun document pour {selectedYear}</p>
                <p className="text-sm text-muted-foreground">
                  Commencez par capturer votre premier document
                </p>
              </div>
              <Button
                onClick={() => router.push('/capture')}
                className="haptic-medium"
              >
                <Camera className="mr-2 h-4 w-4" />
                Capturer un document
              </Button>
            </CardContent>
          </Card>
        ) : (
          documents.map((doc) => (
            <Link
              key={doc.id}
              href={`/review/${doc.id}`}
              onClick={() => playHaptic('light')}
            >
              <Card className={`doc-card ${!doc.is_verified ? 'doc-card-pending' : 'doc-card-verified'} cursor-pointer`}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <img
                      src={doc.image_url}
                      alt="Document"
                      className="w-20 h-20 object-cover rounded-lg border"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${getCategoryColor(doc.category)}`} />
                          <p className="font-medium text-sm truncate">
                            {doc.vendor || doc.category}
                          </p>
                        </div>
                        {doc.amount && (
                          <p className="font-bold text-sm whitespace-nowrap">
                            {formatCurrency(doc.amount)}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">
                        {formatDate(doc.date)}
                      </p>
                      {doc.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {doc.description}
                        </p>
                      )}
                      {!doc.is_verified && (
                        <div className="mt-2">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-500/10 text-yellow-500 text-xs rounded-md">
                            <Filter className="h-3 w-3" />
                            À vérifier
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      {/* FAB for Quick Capture */}
      <Button
        size="lg"
        onClick={() => router.push('/capture')}
        className="mobile-capture-btn bg-green-600 hover:bg-green-700 haptic-medium shadow-2xl"
      >
        <Camera className="h-6 w-6" />
      </Button>
    </div>
  )
}
