export type DictionaryDir = "en-vi" | "vi-en"

export type DictionaryCacheSource = "lexicon" | "free_dictionary_api" | "ai"

export interface DictionaryIpa {
  uk?: string
  us?: string
}

export interface DictionarySenseDto {
  pos?: string
  meaningVi?: string
  meaningEn?: string
  examples?: string[]
}

export interface DictionaryEntryDto {
  found: true
  query: string
  headword: string
  dir: DictionaryDir
  ipa?: DictionaryIpa
  audioUrl?: string | null
  senses: DictionarySenseDto[]
  synonyms?: string[]
  antonyms?: string[]
  translation?: string
  notesVi?: string
  source: DictionaryCacheSource
  attribution?: string
}

export interface DictionaryNotFoundDto {
  found: false
  query: string
  dir: DictionaryDir
  suggestions: string[]
}

export type DictionaryLookupResult = DictionaryEntryDto | DictionaryNotFoundDto

export interface DictionaryLookupParams {
  q: string
  dir?: DictionaryDir
}

export interface DictionaryTranslatePayload {
  text: string
  context?: string
  dir?: DictionaryDir
}
