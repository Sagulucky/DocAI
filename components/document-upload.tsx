'use client'

import React from "react"

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Upload, X } from 'lucide-react'

interface DocumentUploadProps {
  onUploadComplete: (document: any) => void
}

export default function DocumentUpload({ onUploadComplete }: DocumentUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.type === 'application/pdf' || selectedFile.type === 'text/plain') {
        setFile(selectedFile)
        setError('')
        if (!title) {
          setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''))
        }
      } else {
        setError('Please upload a PDF or text file')
      }
    }
  }

  const handleUpload = async () => {
    if (!file || !title) {
      setError('Please select a file and enter a title')
      return
    }

    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', title)

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Upload failed')
      }

      const data = await response.json()
      onUploadComplete(data.document)
      setFile(null)
      setTitle('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload a Document</CardTitle>
        <CardDescription>
          Upload a PDF or text file containing government documents or legal text
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Document Title</label>
          <Input
            type="text"
            placeholder="e.g., Tax Policy 2024"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={loading}
          />
        </div>

        <div
          className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <p className="text-gray-700 font-medium mb-1">
            {file ? file.name : 'Click to upload or drag and drop'}
          </p>
          <p className="text-gray-500 text-sm">PDF or TXT up to 50MB</p>
        </div>

        {file && (
          <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg">
            <span className="text-sm text-gray-700 font-medium">{file.name}</span>
            <button
              onClick={() => setFile(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex gap-4">
          <Button
            onClick={handleUpload}
            disabled={!file || !title || loading}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            {loading ? 'Uploading...' : 'Upload Document'}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setFile(null)
              setTitle('')
              setError('')
            }}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
