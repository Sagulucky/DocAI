import { getSupabaseServerClient } from '@/lib/supabase/server'
import { processDocumentWithGPT4 } from '@/lib/document-processor'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { documentId } = await request.json()

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
    }

    // Get current user and document
    const supabase = await getSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch document
    const { data: document, error: fetchError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // Process document with GPT-4
    const result = await processDocumentWithGPT4(document.content)

    // Store the summary
    const { data: summary, error: summaryError } = await supabase
      .from('document_summaries')
      .insert({
        document_id: documentId,
        user_id: user.id,
        summary: result.summary,
        key_takeaways: result.keyTakeaways,
        sections: result.sections,
      })
      .select()
      .single()

    if (summaryError) {
      return NextResponse.json({ error: summaryError.message }, { status: 500 })
    }

    // Update document status
    await supabase
      .from('documents')
      .update({ processed: true })
      .eq('id', documentId)

    return NextResponse.json({
      success: true,
      summary,
    })
  } catch (error) {
    console.error('Processing error:', error)
    return NextResponse.json(
      { error: 'Failed to process document' },
      { status: 500 }
    )
  }
}
