"use client"

import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"
import type { RevisionEditorProps } from "./revision-editor"

export const LazyRevisionEditor = dynamic<RevisionEditorProps>(
  () => import("./revision-editor").then((mod) => mod.RevisionEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full rounded-lg" />,
  }
)
