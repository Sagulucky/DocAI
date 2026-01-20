import { getSupabaseServerClient } from '@/lib/supabase/server'
import { answerQuestionAboutDocument } from '@/lib/document-processor'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { documentId, question } = await request.json()

    if (!documentId || !question) {
      return NextResponse.json({ error: 'Document ID and question required' }, { status: 400 })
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

    // Get answer from GPT-4
    const answer = await answerQuestionAboutDocument(document.content, question)

    // Store Q&A interaction
    const { data: interaction, error: qaError } = await supabase
      .from('qa_interactions')
      .insert({
        document_id: documentId,
        user_id: user.id,
        question,
        answer,
      })
      .select()
      .single()

    if (qaError) {
      console.error('Q&A storage error:', qaError)
      // Still return the answer even if storage fails
      return NextResponse.json({
        success: true,
        answer,
        question,
      })
    }

    return NextResponse.json({
      success: true,
      answer,
      question,
      interactionId: interaction.id,
    })
  } catch (error) {
    console.error('Q&A error:', error)
    return NextResponse.json(
      { error: 'Failed to answer question' },
      { status: 500 }
    )
  }
}
