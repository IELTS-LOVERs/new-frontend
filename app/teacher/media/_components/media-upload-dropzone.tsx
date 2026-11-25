"use client"

import * as React from "react"
import { IconUpload } from "@tabler/icons-react"

export interface MediaUploadDropzoneProps {
  inputRef: React.RefObject<HTMLInputElement | null>
  onFilesSelected: (files: FileList | null) => void
}

export function MediaUploadDropzone({
  inputRef,
  onFilesSelected,
}: MediaUploadDropzoneProps) {
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="audio/mpeg,audio/wav,image/png,image/jpeg"
        className="hidden"
        onChange={(e) => {
          onFilesSelected(e.target.files)
          e.target.value = ""
        }}
      />

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          onFilesSelected(e.dataTransfer.files)
        }}
        className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted/20 px-6 py-7 text-center transition-all hover:border-primary/50 hover:bg-primary/5"
      >
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
          <IconUpload size={22} />
        </span>
        <div className="space-y-0.5">
          <span className="text-sm font-semibold text-foreground">
            Kéo thả tệp vào đây hoặc bấm để chọn
          </span>
          <p className="text-xs text-muted-foreground">
            MP3, WAV, PNG, JPG · Tối đa 100MB mỗi tệp
          </p>
        </div>
      </label>
    </>
  )
}
