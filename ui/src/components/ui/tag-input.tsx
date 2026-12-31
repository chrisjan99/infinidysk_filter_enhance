import * as React from "react"
import { X } from "lucide-react"
import { useField } from "@/lib/field"
import { cn } from "@/lib/utils"

// Up to 8 folders, as the server nests them.
const PATTERN = "[A-Za-z0-9_\\-]+(/[A-Za-z0-9_\\-]+){0,7}"
const VALID = new RegExp(`^(${PATTERN})?$`)
const valid = (tag: string) => VALID.test(tag)
/** Text that a next folder name completes: "audio/". */
const partial = (tag: string) => tag.endsWith("/") && tag.split("/").length <= 8 && valid(tag.slice(0, -1)) && tag !== "/"

/**
 * Chips with a trailing input; Enter, comma or space adds, Backspace on empty removes the last. Text with other
 * characters stays in the input with an error, so nothing the user typed is changed or dropped silently.
 */
function TagInput({
  id,
  value,
  disabled,
  remove,
  invalid,
  onUnfinished,
  onChange,
}: {
  id: string
  value: string[]
  disabled: boolean
  /** The label of the button that removes a tag: "Remove category tv". */
  remove: (tag: string) => string
  /** The error while the text is not a category: letters, numbers, dashes and underscores, with `/` between folders. */
  invalid: string
  /** Whether the input holds text that is not a tag yet. Must be stable, such as a state setter. */
  onUnfinished: (unfinished: boolean) => void
  onChange: (value: string[]) => void
}) {
  const [text, setText] = React.useState("")
  const field = useField()
  // Whether the user left a text that ends in a slash.
  const [left, setLeft] = React.useState(false)
  const bad = !valid(text) && (left || !partial(text))
  const unfinished = text !== ""
  React.useEffect(() => {
    onUnfinished(unfinished)
    return () => onUnfinished(false)
  }, [unfinished, onUnfinished])
  const add = () => {
    if (!valid(text)) {
      setLeft(true)
      return
    }
    if (text && !value.includes(text)) onChange([...value, text])
    setText("")
  }
  return (
    <>
      <div
        data-slot="tag-input"
        className={cn(
          "flex min-h-8 w-full flex-wrap items-center gap-1.5 rounded-lg border border-muted-foreground/80 px-1.5 py-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
          bad && "border-destructive focus-within:border-destructive focus-within:ring-destructive/20 dark:focus-within:ring-destructive/40",
          disabled && "pointer-events-none cursor-not-allowed opacity-50"
        )}
      >
        {value.map((tag) => (
          <span key={tag} className="flex h-6 items-center gap-1 rounded-full border border-input pr-1 pl-2.5 text-sm">
            {tag}
            <button
              type="button"
              aria-label={remove(tag)}
              disabled={disabled}
              className="-my-1 grid size-6 place-items-center rounded-full text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                // This button goes away with its chip: focus the next chip's button, or the input after the last chip.
                const next = e.currentTarget.parentElement?.nextElementSibling
                const target = next?.querySelector("button") ?? next
                if (target instanceof HTMLElement) target.focus()
                onChange(value.filter((t) => t !== tag))
              }}
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          disabled={disabled}
          value={text}
          // Stops a save while the text is not a tag, instead of saving without it.
          pattern={PATTERN}
          aria-invalid={bad || field["aria-invalid"]}
          aria-describedby={[bad && `${id}-invalid`, field["aria-describedby"]].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            // Android keyboards report commas and spaces as "Unidentified" keys, so split here too.
            const parts = e.target.value.split(/[\s,]+/)
            const rest = parts.pop() ?? ""
            setLeft(false)
            const added = parts.filter((p) => p && valid(p) && !value.includes(p))
            if (added.length) onChange([...value, ...new Set(added)])
            setText([...parts.filter((p) => !valid(p)), rest].filter(Boolean).join(" "))
          }}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "," || e.key === " ") {
              e.preventDefault()
              add()
            } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1))
          }}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none"
        />
      </div>
      {bad && (
        <p id={`${id}-invalid`} role="alert" className="text-destructive text-xs">
          {invalid}
        </p>
      )}
    </>
  )
}

export { TagInput }
