import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ImagePlus, X, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export interface ImagePreview {
  file: File
  preview: string
  observation?: string
  concerns?: string[]
  tags?: string[]
  analyzing?: boolean
}

interface ImageUploadProps {
  images: ImagePreview[]
  onImagesChange: (images: ImagePreview[]) => void
  onAnalyze?: (file: File) => Promise<{ observation: string; concerns: string[]; tags: string[] }>
  disabled?: boolean
}

export function ImageUpload({ images, onImagesChange, onAnalyze, disabled }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const addFiles = async (files: FileList | File[]) => {
    const newImages: ImagePreview[] = []
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      const preview = URL.createObjectURL(file)
      newImages.push({ file, preview, analyzing: !!onAnalyze })
    }
    const updated = [...images, ...newImages]
    onImagesChange(updated)

    if (onAnalyze) {
      for (let i = 0; i < newImages.length; i++) {
        const idx = images.length + i
        try {
          const result = await onAnalyze(newImages[i].file)
          onImagesChange(
            updated.map((img, j) =>
              j === idx
                ? { ...img, ...result, analyzing: false }
                : img
            )
          )
        } catch {
          onImagesChange(
            updated.map((img, j) =>
              j === idx ? { ...img, analyzing: false } : img
            )
          )
        }
      }
    }
  }

  const removeImage = (index: number) => {
    URL.revokeObjectURL(images[index].preview)
    onImagesChange(images.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files) addFiles(e.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
          disabled={disabled}
        />
        <ImagePlus className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground mb-3">
          Drag & drop images or click to upload
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          Choose Images
        </Button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden border bg-card">
              <img src={img.preview} alt="" className="w-full h-32 object-cover" />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              {img.analyzing && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <Loader2 className="h-6 w-6 text-white animate-spin" />
                </div>
              )}
              {img.observation && (
                <div className="p-2 space-y-1">
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{img.observation}</p>
                  {img.tags && (
                    <div className="flex flex-wrap gap-1">
                      {img.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[9px] px-1 py-0">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
