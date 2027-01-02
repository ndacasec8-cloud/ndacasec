const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

const inline = (value: string) =>
  escapeHtml(value)
    .replaceAll(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replaceAll(/\*(.+?)\*/g, "<em>$1</em>")
    .replaceAll(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noreferrer">$1</a>')

export const renderMarkdown = (source: string) => {
  const blocks = source.replaceAll("\r\n", "\n").split(/\n{2,}/)
  return blocks
    .map((block) => {
      const lines = block.split("\n")
      if (lines.every((line) => line.startsWith("- "))) {
        return `<ul>${lines.map((line) => `<li>${inline(line.slice(2))}</li>`).join("")}</ul>`
      }
      if (block.startsWith("### ")) return `<h3>${inline(block.slice(4))}</h3>`
      if (block.startsWith("## ")) return `<h2>${inline(block.slice(3))}</h2>`
      if (block.startsWith("# ")) return `<h1>${inline(block.slice(2))}</h1>`
      return `<p>${lines.map((line) => inline(line)).join("<br />")}</p>`
    })
    .join("")
}

export const Markdown = ({ source }: { source: string }) => (
  <div
    className="prose max-w-none space-y-3 text-[var(--color-foreground)]"
    dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }}
  />
)
