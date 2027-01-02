const embedUrl = (url: string) => {
  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes("youtu")) {
      const id = parsed.hostname.includes("youtu.be")
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get("v")
      return id ? `https://www.youtube.com/embed/${id}` : null
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).at(-1)
      return id ? `https://player.vimeo.com/video/${id}` : null
    }
  } catch {
    return null
  }
  return null
}

export const VideoCard = ({
  title,
  description,
  url,
  thumbnailUrl,
  duration,
  speaker,
}: {
  title: string
  description: string
  url: string
  thumbnailUrl?: string | null
  duration?: string | null
  speaker?: string | null
}) => {
  const embed = embedUrl(url)
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-sm">
      {embed ? (
        <iframe
          title={title}
          src={embed}
          className="aspect-video w-full rounded-lg"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnailUrl} alt="" className="aspect-video w-full rounded-lg object-cover" />
      ) : null}
      <h2 className="mt-4 text-xl font-bold">{title}</h2>
      <p className="mt-2 text-[var(--color-muted-foreground)]">{description}</p>
      <p className="mt-2 type-help">
        {[speaker, duration].filter(Boolean).join(" · ")}
      </p>
    </article>
  )
}
