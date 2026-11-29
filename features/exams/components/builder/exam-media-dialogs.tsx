"use client"

import { toast } from "sonner"
import type { MediaItem } from "@/lib/api/types"
import type { ExamBuilderState } from "@/features/exams/hooks/use-exam-builder-state"
import { BankGroupSheet } from "@/features/exams/components/bank-group-sheet"
import { QuestionTypePickerDialog } from "@/features/questions/question-type-picker-dialog"
import { MediaPicker } from "@/components/shared/media-picker"

export function ExamMediaDialogs({ state }: { state: ExamBuilderState }) {
  const {
    active,
    activeIndex,
    bankOpen,
    setBankOpen,
    mediaPickerOpen,
    setMediaPickerOpen,
    sharedAudioPickerOpen,
    setSharedAudioPickerOpen,
    imagePickerOpen,
    setImagePickerOpen,
    bannerPickerOpen,
    setBannerPickerOpen,
    groupTypePickerOpen,
    setGroupTypePickerOpen,
    addGroupsFromBank,
    addSectionMedia,
    updateExam,
    addQuestionGroup,
  } = state

  return (
    <>
      <BankGroupSheet
        open={bankOpen}
        onOpenChange={setBankOpen}
        section={active}
        onAddGroups={addGroupsFromBank}
      />

      <MediaPicker
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        type="audio"
        onSelect={(asset) => {
          if (!active) return
          const item: MediaItem = {
            id: asset.id,
            url: asset.url,
            type: "audio",
            originalName: asset.originalName,
          }
          addSectionMedia(activeIndex, item)
        }}
      />

      <MediaPicker
        open={sharedAudioPickerOpen}
        onOpenChange={setSharedAudioPickerOpen}
        type="audio"
        onSelect={(asset) => {
          updateExam({
            listeningAudioMediaId: asset.id,
            listeningAudio: {
              id: asset.id,
              url: asset.url,
              type: "audio",
              originalName: asset.originalName,
            },
          })
        }}
      />

      <MediaPicker
        open={imagePickerOpen}
        onOpenChange={setImagePickerOpen}
        type="image"
        onSelect={(asset) => {
          if (!active) return
          if ((active.media ?? []).some((m) => m.id === asset.id)) {
            toast.info("Ảnh này đã được gắn vào phần.")
            return
          }
          const item: MediaItem = {
            id: asset.id,
            url: asset.url,
            type: "image",
            originalName: asset.originalName,
          }
          addSectionMedia(activeIndex, item)
          toast.success("Đã gắn ảnh minh hoạ cho phần.")
        }}
      />

      <MediaPicker
        open={bannerPickerOpen}
        onOpenChange={setBannerPickerOpen}
        type="image"
        onSelect={(asset) => {
          updateExam({ bannerUrl: asset.url })
          setBannerPickerOpen(false)
          toast.success("Đã cập nhật ảnh banner cho đề thi!")
        }}
      />

      <QuestionTypePickerDialog
        open={groupTypePickerOpen}
        onOpenChange={setGroupTypePickerOpen}
        activeSection={active}
        onSelectType={addQuestionGroup}
      />
    </>
  )
}
