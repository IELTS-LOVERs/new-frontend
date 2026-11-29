"use client"

import * as React from "react"

export function useExamBuilderDialogs() {
  const [saveConfirmOpen, setSaveConfirmOpen] = React.useState(false)
  const [bankOpen, setBankOpen] = React.useState(false)
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false)
  const [sharedAudioPickerOpen, setSharedAudioPickerOpen] = React.useState(false)
  const [imagePickerOpen, setImagePickerOpen] = React.useState(false)
  const [bannerPickerOpen, setBannerPickerOpen] = React.useState(false)
  const [publishConfirmOpen, setPublishConfirmOpen] = React.useState(false)
  const [errorsOpen, setErrorsOpen] = React.useState(false)
  const [successOpen, setSuccessOpen] = React.useState(false)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [passagePreview, setPassagePreview] = React.useState(false)
  const [deleteTargetIndex, setDeleteTargetIndex] = React.useState<number | null>(null)
  const [groupTypePickerOpen, setGroupTypePickerOpen] = React.useState(false)
  const [curriculumOpen, setCurriculumOpen] = React.useState(false)
  const [resourcesOpen, setResourcesOpen] = React.useState(false)
  const [bandDialogOpen, setBandDialogOpen] = React.useState(false)

  return {
    saveConfirmOpen,
    setSaveConfirmOpen,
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
    publishConfirmOpen,
    setPublishConfirmOpen,
    errorsOpen,
    setErrorsOpen,
    successOpen,
    setSuccessOpen,
    assignOpen,
    setAssignOpen,
    passagePreview,
    setPassagePreview,
    deleteTargetIndex,
    setDeleteTargetIndex,
    groupTypePickerOpen,
    setGroupTypePickerOpen,
    curriculumOpen,
    setCurriculumOpen,
    resourcesOpen,
    setResourcesOpen,
    bandDialogOpen,
    setBandDialogOpen,
  }
}
