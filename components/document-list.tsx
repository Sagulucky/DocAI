'use client'

import { getSupabaseClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Trash2, FileText, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface DocumentListProps {
  documents: any[]
  onDelete: (documentId: string) => void
}

export default function DocumentList({ documents, onDelete }: DocumentListProps) {
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return
    }

    setDeleting(documentId)
    try {
      const supabase = getSupabaseClient()
      await supabase.from('documents').delete().eq('id', documentId)
      onDelete(documentId)
    } catch (error) {
      console.error('Delete error:', error)
      alert('Failed to delete document')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => (
        <Card key={doc.id} className="hover:shadow-lg transition-shadow overflow-hidden">
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{doc.title}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(doc.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Status:</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    doc.processed
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {doc.processed ? 'Processed' : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Size:</span>
                <span className="text-gray-900">
                  {(doc.file_size / 1024).toFixed(2)} KB
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Link href={`/document/${doc.id}`} className="flex-1">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center gap-2">
                  View
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleDelete(doc.id)}
                disabled={deleting === doc.id}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
