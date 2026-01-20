export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import * as pdfjsLib from 'pdfjs-dist'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const title = formData.get('title') as string

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Get current user
    const supabase = await getSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Read file content
    const buffer = await file.arrayBuffer()
    let extractedText = ''

    // Extract text from PDF
    if (file.type === 'application/pdf') {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`
        const pdf = await pdfjsLib.getDocument(new Uint8Array(buffer)).promise
        
        for (let i = 0; i < pdf.numPages; i++) {
          const page = await pdf.getPage(i + 1)
          const textContent = await page.getTextContent()
          extractedText += textContent.items.map((item: any) => item.str).join(' ') + '\n'
        }
      } catch (error) {
        console.error('PDF extraction error:', error)
        extractedText = 'Failed to extract text from PDF'
      }
    } else {
      // For other file types, convert to text
      extractedText = await file.text()
    }

    // Store document metadata in database
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        title: title || file.name,
        content: extractedText,
        file_type: file.type,
        file_size: file.size,
      })
      .select()
      .single()

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      document,
      extractedText,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to process upload' },
      { status: 500 }
    )
  }
}
