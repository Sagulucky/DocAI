'use client'

import React from "react"

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Zap, MessageCircle, FileText } from 'lucide-react'
import Link from 'next/link'

interface DocumentSummary {
  id: string
  summary: string
  key_takeaways: string[]
  sections: Array<{
    title: string
    simplified: string
  }>
}

export default function DocumentViewerPage() {
  const params = useParams()
  const router = useRouter()
  const documentId = params.id as string

  const [document, setDocument] = useState<any>(null)
  const [summary, setSummary] = useState<DocumentSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [question, setQuestion] = useState('')
  const [qaHistory, setQaHistory] = useState<any[]>([])
  const [answeringQuestion, setAnsweringQuestion] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadDocument = async () => {
      try {
        const supabase = getSupabaseClient()

        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push('/auth/login')
          return
        }

        // Fetch document
        const { data: doc, error: docError } = await supabase
          .from('documents')
          .select('*')
          .eq('id', documentId)
          .eq('user_id', user.id)
          .single()

        if (docError || !doc) {
          setError('Document not found')
          return
        }

        setDocument(doc)

        // Fetch summary if available
        const { data: summaryData } = await supabase
          .from('document_summaries')
          .select('*')
          .eq('document_id', documentId)
          .eq('user_id', user.id)
          .single()

        if (summaryData) {
          setSummary(summaryData)
        }

        // Fetch Q&A history
        const { data: qaData } = await supabase
          .from('qa_interactions')
          .select('*')
          .eq('document_id', documentId)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (qaData) {
          setQaHistory(qaData)
        }
      } catch (err) {
        setError('Failed to load document')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadDocument()
  }, [documentId, router])

  const handleProcess = async () => {
    setProcessing(true)
    setError('')

    try {
      const response = await fetch('/api/documents/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId }),
      })

      if (!response.ok) {
        throw new Error('Failed to process document')
      }

      const data = await response.json()
      setSummary(data.summary)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed')
    } finally {
      setProcessing(false)
    }
  }

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim()) return

    setAnsweringQuestion(true)
    setError('')

    try {
      const response = await fetch('/api/documents/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, question }),
      })

      if (!response.ok) {
        throw new Error('Failed to answer question')
      }

      const data = await response.json()
      setQaHistory([data, ...qaHistory])
      setQuestion('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to answer')
    } finally {
      setAnsweringQuestion(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading document...</p>
        </div>
      </div>
    )
  }

  if (error && !document) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Link href="/dashboard">
              <Button className="w-full">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-blue-600" />
                  {document?.title}
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                  Uploaded {new Date(document?.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            {!summary && (
              <Button
                onClick={handleProcess}
                disabled={processing}
                className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                {processing ? 'Processing...' : 'Simplify Document'}
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!summary ? (
          <Card className="text-center py-12">
            <CardContent>
              <Zap className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Ready to Simplify?
              </h3>
              <p className="text-gray-600 mb-6">
                Click the button above to have our AI analyze and simplify this document
              </p>
              <Button
                onClick={handleProcess}
                disabled={processing}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {processing ? 'Processing...' : 'Start Simplification'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="summary" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="sections">Sections</TabsTrigger>
              <TabsTrigger value="qa">Q&A</TabsTrigger>
            </TabsList>

            {/* Summary Tab */}
            <TabsContent value="summary">
              <div className="grid gap-6">
                {/* Key Takeaways */}
                <Card>
                  <CardHeader>
                    <CardTitle>Key Takeaways</CardTitle>
                    <CardDescription>
                      Most important points from this document
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {summary.key_takeaways.map((takeaway, idx) => (
                        <li key={idx} className="flex gap-3">
                          <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                            {idx + 1}
                          </span>
                          <span className="text-gray-700 pt-0.5">{takeaway}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle>Plain Language Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700 leading-relaxed">{summary.summary}</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Sections Tab */}
            <TabsContent value="sections">
              <div className="grid gap-4">
                {summary.sections.map((section, idx) => (
                  <Card key={idx}>
                    <CardHeader>
                      <CardTitle className="text-lg">{section.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 leading-relaxed">
                        {section.simplified}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Q&A Tab */}
            <TabsContent value="qa">
              <Card>
                <CardHeader>
                  <CardTitle>Ask Questions</CardTitle>
                  <CardDescription>
                    Ask anything about this document and get plain-language answers
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Question Form */}
                  <form onSubmit={handleAskQuestion} className="space-y-4">
                    <div className="flex gap-3">
                      <Input
                        placeholder="Ask a question about this document..."
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        disabled={answeringQuestion}
                      />
                      <Button
                        type="submit"
                        disabled={answeringQuestion || !question.trim()}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {answeringQuestion ? 'Answering...' : 'Ask'}
                      </Button>
                    </div>
                  </form>

                  {/* Q&A History */}
                  {qaHistory.length > 0 && (
                    <div className="space-y-4 pt-4 border-t">
                      {qaHistory.map((qa) => (
                        <div key={qa.id} className="space-y-2">
                          <div className="bg-blue-50 p-4 rounded-lg">
                            <div className="flex gap-2">
                              <MessageCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                              <p className="text-gray-900 font-medium">{qa.question}</p>
                            </div>
                          </div>
                          <div className="bg-green-50 p-4 rounded-lg ml-6">
                            <p className="text-gray-700">{qa.answer}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  )
}
