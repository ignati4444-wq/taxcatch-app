export type DocumentCategory = 'Invoice' | 'Receipt' | 'Equipment' | 'Contract' | 'Banking' | 'Other'
export type ExpenseCategory = 'Office' | 'Equipment' | 'Travel' | 'Communications' | 'Professional' | 'Marketing' | 'Other'

export interface TaxDocument {
  id: string
  user_id: string
  category: DocumentCategory
  vendor: string | null
  amount: number | null
  date: string
  tax_year: number
  description: string | null
  expense_category: ExpenseCategory | null
  image_url: string
  ocr_text: string | null
  confidence: number | null
  is_verified: boolean
  created_at: string
}

export interface Vendor {
  id: string
  user_id: string
  name: string
  category: DocumentCategory
  frequency: number
}

export interface TaxSummary {
  user_id: string
  year: number
  total_income: number
  total_expenses: number
  category_totals: Record<string, number>
}

export interface PendingUpload {
  id: string
  image_data: string
  metadata: {
    category?: DocumentCategory
    vendor?: string
    amount?: number
    date?: string
  }
  created_at: number
}
