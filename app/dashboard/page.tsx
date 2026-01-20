'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import DocumentUpload from '@/components/document-upload'
import DocumentList from '@/components/document-list'
import { LogOut, Upload } from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [documents, setDocuments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)

  useEffect(() => {
    const initializePage = async () => {
      const supabase = getSupabaseClient()

      // Get current user
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (!currentUser) {
        router.push('/auth/login')
        return
      }

      setUser(currentUser)

      // Fetch user documents
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setDocuments(data)
      }

      setLoading(false)
    }

    initializePage()
  }, [router])

  const handleLogout = async () => {
    const supabase = getSupabaseClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const handleDocumentUpload = (newDocument: any) => {
    setDocuments([newDocument, ...documents])
    setShowUpload(false)
  }

  const handleDocumentDelete = (documentId: string) => {
    setDocuments(documents.filter((doc) => doc.id !== documentId))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your documents...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
              D
            </div>
            <h1 className="text-2xl font-bold text-gray-900">DocAI</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-600 text-sm">{user?.email}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center gap-2 bg-transparent"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome to DocAI</h2>
          <p className="text-gray-600">
            Upload government documents and we'll simplify them for you in plain language
          </p>
        </div>

        {/* Upload Section */}
        <div className="mb-8">
          {showUpload ? (
            <DocumentUpload onUploadComplete={handleDocumentUpload} />
          ) : (
            <Card className="border-2 border-dashed border-blue-300 bg-blue-50">
              <CardContent className="py-12 text-center">
                <Upload className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Upload a Document
                </h3>
                <p className="text-gray-600 mb-6">
                  PDF or text files with government documents, legal texts, or policy documents
                </p>
                <Button
                  onClick={() => setShowUpload(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Upload Document
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Documents List */}
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Your Documents</h3>
          {documents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-600">
                  No documents yet. Upload your first document to get started!
                </p>
              </CardContent>
            </Card>
          ) : (
            <DocumentList
              documents={documents}
              onDelete={handleDocumentDelete}
            />
          )}
        </div>
      </main>
    </div>
  )
}
