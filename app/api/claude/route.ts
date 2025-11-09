import { NextRequest, NextResponse } from 'next/server'

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY

export async function POST(request: NextRequest) {
  try {
    const { ocrText, imageUrl } = await request.json()

    if (!ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      )
    }

    const prompt = `Analysez ce document fiscal québécois et extrayez les informations suivantes au format JSON strict:

Texte OCR du document:
${ocrText}

Retournez UNIQUEMENT un objet JSON valide avec cette structure exacte:
{
  "category": "Invoice" | "Receipt" | "Equipment" | "Contract" | "Banking" | "Other",
  "expense_category": "Office" | "Equipment" | "Travel" | "Communications" | "Professional" | "Marketing" | "Other",
  "vendor": "Nom du fournisseur",
  "amount": montant numérique (sans symbole $),
  "date": "YYYY-MM-DD",
  "description": "Description courte du document"
}

Règles importantes:
- Si la date n'est pas trouvée, utilisez la date actuelle
- Si le montant n'est pas trouvé, mettez null
- Vendor doit être le nom exact du commerçant/fournisseur
- Description doit être en français, max 100 caractères
- Soyez précis pour les catégories québécoises (TVQ/TPS)

Retournez SEULEMENT le JSON, rien d'autre.`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('Claude API error:', errorData)
      return NextResponse.json(
        { error: 'AI categorization failed' },
        { status: response.status }
      )
    }

    const data = await response.json()
    const content = data.content[0].text

    // Parse the JSON response from Claude
    let categorization
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        categorization = JSON.parse(jsonMatch[0])
      } else {
        categorization = JSON.parse(content)
      }
    } catch (parseError) {
      console.error('Failed to parse Claude response:', content)
      // Return default values if parsing fails
      categorization = {
        category: 'Other',
        expense_category: 'Other',
        vendor: null,
        amount: null,
        date: new Date().toISOString().split('T')[0],
        description: 'Catégorisation automatique non disponible',
      }
    }

    return NextResponse.json(categorization)
  } catch (error) {
    console.error('Error in Claude API route:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
