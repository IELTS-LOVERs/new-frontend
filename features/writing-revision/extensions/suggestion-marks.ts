import { Mark, mergeAttributes } from "@tiptap/core"

export interface SuggestionMarkOptions {
  HTMLAttributes: Record<string, unknown>
}

export const SuggestionInsert = Mark.create<SuggestionMarkOptions>({
  name: "suggestionInsert",
  inclusive: false,
  excludes: "",

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      sid: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-sid"),
        renderHTML: (attributes) => {
          if (!attributes.sid) return {}
          return { "data-sid": String(attributes.sid) }
        },
      },
    }
  },

  parseHTML() {
    return [
      { tag: "ins[data-suggestion-insert]" },
      { tag: "ins[data-sid]" },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "ins",
      mergeAttributes(
        {
          class: "sg-ins",
          "data-suggestion-insert": "true",
        },
        this.options.HTMLAttributes,
        HTMLAttributes
      ),
      0,
    ]
  },
})

export const SuggestionDelete = Mark.create<SuggestionMarkOptions>({
  name: "suggestionDelete",
  inclusive: false,
  excludes: "",

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      sid: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-sid"),
        renderHTML: (attributes) => {
          if (!attributes.sid) return {}
          return { "data-sid": String(attributes.sid) }
        },
      },
    }
  },

  parseHTML() {
    return [
      { tag: "del[data-suggestion-delete]" },
      { tag: "del[data-sid]" },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "del",
      mergeAttributes(
        {
          class: "sg-del",
          "data-suggestion-delete": "true",
        },
        this.options.HTMLAttributes,
        HTMLAttributes
      ),
      0,
    ]
  },
})
