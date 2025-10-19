'use client'

import { useState, useEffect, useRef } from 'react'
import { MediaAsset } from '@/types'

interface MediaManagerProps {
  projectId: string
  onMediaUpdate?: () => void
}

const FILE_TYPE_ICONS = {
  image: (
    <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  video: (
    <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  document: (
    <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString()
}

export default function MediaManager({ projectId, onMediaUpdate }: MediaManagerProps) {
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'document'>('all')
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchMediaAssets()
  }, [projectId, filter])

  const fetchMediaAssets = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filter !== 'all') {
        params.append('type', filter)
      }

      const response = await fetch(`/api/projects/${projectId}/media?${params}`)
      if (!response.ok) {
        throw new Error('Failed to fetch media assets')
      }

      const data = await response.json()
      if (data.success) {
        setMediaAssets(data.data)
      } else {
        throw new Error(data.error?.message || 'Failed to fetch media assets')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    // Determine file type
    let fileType: 'image' | 'video' | 'document'
    if (selectedFile.type.startsWith('image/')) {
      fileType = 'image'
    } else if (selectedFile.type.startsWith('video/')) {
      fileType = 'video'
    } else {
      fileType = 'document'
    }

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('file_type', fileType)

      const response = await fetch(`/api/projects/${projectId}/media`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to upload file')
      }

      const data = await response.json()
      if (data.success) {
        setSelectedFile(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        fetchMediaAssets()
        onMediaUpdate?.()
      } else {
        throw new Error(data.error?.message || 'Failed to upload file')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (asset: MediaAsset) => {
    if (!confirm(`Are you sure you want to delete "${asset.file_name}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/media/${asset.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete media asset')
      }

      fetchMediaAssets()
      onMediaUpdate?.()
      setSelectedAsset(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media asset')
    }
  }

  const handleBulkDelete = async () => {
    if (!confirm('Are you sure you want to delete all media assets for this project? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/projects/${projectId}/media`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete media assets')
      }

      fetchMediaAssets()
      onMediaUpdate?.()
      setSelectedAsset(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media assets')
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Upload Media</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select File
            </label>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md"
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              disabled={uploading}
            />
          </div>

          {selectedFile && (
            <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                  <p className="text-sm text-gray-500">
                    {formatFileSize(selectedFile.size)} • {selectedFile.type}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedFile(null)
                    if (fileInputRef.current) {
                      fileInputRef.current.value = ''
                    }
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Controls */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <label className="block text-sm font-medium text-gray-700">
              Filter:
            </label>
            <div className="flex gap-2">
              {(['all', 'image', 'video', 'document'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setFilter(type)}
                  className={`px-3 py-1 text-sm rounded-full ${
                    filter === type
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {mediaAssets.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Delete All
            </button>
          )}
        </div>
      </div>

      {/* Media Assets Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : mediaAssets.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No media assets</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filter === 'all' ? 'No media assets uploaded yet.' : `No ${filter} assets found.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaAssets.map((asset) => (
            <div
              key={asset.id}
              className={`bg-white border rounded-lg overflow-hidden cursor-pointer transition-all hover:shadow-md ${
                selectedAsset?.id === asset.id ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'
              }`}
              onClick={() => setSelectedAsset(asset)}
            >
              {/* Preview */}
              <div className="aspect-square bg-gray-100 flex items-center justify-center">
                {asset.file_type === 'image' ? (
                  <img
                    src={asset.thumbnail_url || asset.file_url}
                    alt={asset.file_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    {FILE_TYPE_ICONS[asset.file_type]}
                    <p className="mt-2 text-xs text-gray-500 text-center px-2">
                      {asset.file_name}
                    </p>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-4">
                <h4 className="text-sm font-medium text-gray-900 truncate">
                  {asset.file_name}
                </h4>
                <div className="mt-1 space-y-1">
                  <p className="text-xs text-gray-500">
                    {formatFileSize(asset.file_size)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(asset.created_at)}
                  </p>
                  {(asset.width || asset.height) && (
                    <p className="text-xs text-gray-500">
                      {asset.width} × {asset.height}
                    </p>
                  )}
                  {asset.duration_seconds && (
                    <p className="text-xs text-gray-500">
                      {Math.floor(asset.duration_seconds / 60)}:{(asset.duration_seconds % 60).toString().padStart(2, '0')}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      asset.optimized
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {asset.optimized ? 'Optimized' : 'Original'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Asset Detail Modal */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Media Asset Details</h3>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Preview */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Preview</h4>
                  <div className="bg-gray-100 rounded-lg overflow-hidden">
                    {selectedAsset.file_type === 'image' ? (
                      <img
                        src={selectedAsset.file_url}
                        alt={selectedAsset.file_name}
                        className="w-full h-auto"
                      />
                    ) : selectedAsset.file_type === 'video' ? (
                      <video
                        src={selectedAsset.file_url}
                        controls
                        className="w-full h-auto"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12">
                        {FILE_TYPE_ICONS[selectedAsset.file_type]}
                        <p className="mt-4 text-sm text-gray-600">{selectedAsset.file_name}</p>
                        <a
                          href={selectedAsset.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Download
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">File Information</h4>
                  <dl className="space-y-2">
                    <div className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-500">Filename:</dt>
                      <dd className="text-sm text-gray-900">{selectedAsset.file_name}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-500">Type:</dt>
                      <dd className="text-sm text-gray-900">{selectedAsset.mime_type}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-500">Size:</dt>
                      <dd className="text-sm text-gray-900">{formatFileSize(selectedAsset.file_size)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-500">Uploaded:</dt>
                      <dd className="text-sm text-gray-900">{formatDate(selectedAsset.created_at)}</dd>
                    </div>
                    {selectedAsset.width && selectedAsset.height && (
                      <div className="flex justify-between">
                        <dt className="text-sm font-medium text-gray-500">Dimensions:</dt>
                        <dd className="text-sm text-gray-900">{selectedAsset.width} × {selectedAsset.height}</dd>
                      </div>
                    )}
                    {selectedAsset.duration_seconds && (
                      <div className="flex justify-between">
                        <dt className="text-sm font-medium text-gray-500">Duration:</dt>
                        <dd className="text-sm text-gray-900">
                          {Math.floor(selectedAsset.duration_seconds / 60)}:{(selectedAsset.duration_seconds % 60).toString().padStart(2, '0')}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-500">Status:</dt>
                      <dd className="text-sm">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          selectedAsset.optimized
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {selectedAsset.optimized ? 'Optimized' : 'Original'}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  {/* Actions */}
                  <div className="mt-6 flex gap-3">
                    <a
                      href={selectedAsset.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      View Original
                    </a>
                    {selectedAsset.thumbnail_url && (
                      <a
                        href={selectedAsset.thumbnail_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        View Thumbnail
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(selectedAsset)}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}