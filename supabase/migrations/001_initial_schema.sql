-- Create enum types
CREATE TYPE document_category AS ENUM ('Invoice', 'Receipt', 'Equipment', 'Contract', 'Banking', 'Other');
CREATE TYPE expense_category AS ENUM ('Office', 'Equipment', 'Travel', 'Communications', 'Professional', 'Marketing', 'Other');

-- Create tax_documents table
CREATE TABLE tax_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category document_category NOT NULL,
  vendor TEXT,
  amount DECIMAL(10, 2),
  date DATE NOT NULL,
  tax_year INTEGER NOT NULL,
  description TEXT,
  expense_category expense_category,
  image_url TEXT NOT NULL,
  ocr_text TEXT,
  confidence FLOAT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create vendors table
CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category document_category NOT NULL,
  frequency INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- Create tax_summaries table
CREATE TABLE tax_summaries (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  total_income DECIMAL(12, 2) DEFAULT 0,
  total_expenses DECIMAL(12, 2) DEFAULT 0,
  category_totals JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, year)
);

-- Create indexes for better query performance
CREATE INDEX idx_tax_documents_user_id ON tax_documents(user_id);
CREATE INDEX idx_tax_documents_tax_year ON tax_documents(tax_year);
CREATE INDEX idx_tax_documents_date ON tax_documents(date);
CREATE INDEX idx_tax_documents_category ON tax_documents(category);
CREATE INDEX idx_tax_documents_is_verified ON tax_documents(is_verified);
CREATE INDEX idx_vendors_user_id ON vendors(user_id);
CREATE INDEX idx_vendors_frequency ON vendors(frequency DESC);

-- Enable Row Level Security
ALTER TABLE tax_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_summaries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tax_documents
CREATE POLICY "Users can view their own documents"
  ON tax_documents FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own documents"
  ON tax_documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own documents"
  ON tax_documents FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own documents"
  ON tax_documents FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for vendors
CREATE POLICY "Users can view their own vendors"
  ON vendors FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own vendors"
  ON vendors FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vendors"
  ON vendors FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own vendors"
  ON vendors FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for tax_summaries
CREATE POLICY "Users can view their own tax summaries"
  ON tax_summaries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tax summaries"
  ON tax_summaries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tax summaries"
  ON tax_summaries FOR UPDATE
  USING (auth.uid() = user_id);

-- Create storage bucket for tax documents
INSERT INTO storage.buckets (id, name, public) VALUES ('tax-documents', 'tax-documents', false);

-- Create storage policies
CREATE POLICY "Users can upload their own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'tax-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'tax-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own documents"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'tax-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own documents"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'tax-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Function to update tax summaries
CREATE OR REPLACE FUNCTION update_tax_summary()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    INSERT INTO tax_summaries (user_id, year, total_expenses, category_totals)
    SELECT
      user_id,
      tax_year,
      COALESCE(SUM(amount), 0) as total_expenses,
      jsonb_object_agg(expense_category, COALESCE(SUM(amount), 0)) as category_totals
    FROM tax_documents
    WHERE user_id = NEW.user_id AND tax_year = NEW.tax_year AND amount IS NOT NULL
    GROUP BY user_id, tax_year
    ON CONFLICT (user_id, year)
    DO UPDATE SET
      total_expenses = EXCLUDED.total_expenses,
      category_totals = EXCLUDED.category_totals,
      updated_at = NOW();
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO tax_summaries (user_id, year, total_expenses, category_totals)
    SELECT
      user_id,
      tax_year,
      COALESCE(SUM(amount), 0) as total_expenses,
      jsonb_object_agg(expense_category, COALESCE(SUM(amount), 0)) as category_totals
    FROM tax_documents
    WHERE user_id = OLD.user_id AND tax_year = OLD.tax_year AND amount IS NOT NULL
    GROUP BY user_id, tax_year
    ON CONFLICT (user_id, year)
    DO UPDATE SET
      total_expenses = EXCLUDED.total_expenses,
      category_totals = EXCLUDED.category_totals,
      updated_at = NOW();
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for tax summary updates
CREATE TRIGGER update_tax_summary_trigger
AFTER INSERT OR UPDATE OR DELETE ON tax_documents
FOR EACH ROW
EXECUTE FUNCTION update_tax_summary();

-- Function to increment vendor frequency
CREATE OR REPLACE FUNCTION increment_vendor_frequency()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.vendor IS NOT NULL THEN
    INSERT INTO vendors (user_id, name, category, frequency)
    VALUES (NEW.user_id, NEW.vendor, NEW.category, 1)
    ON CONFLICT (user_id, name)
    DO UPDATE SET frequency = vendors.frequency + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for vendor frequency
CREATE TRIGGER increment_vendor_frequency_trigger
AFTER INSERT ON tax_documents
FOR EACH ROW
EXECUTE FUNCTION increment_vendor_frequency();
