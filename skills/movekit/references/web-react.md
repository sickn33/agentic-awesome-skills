# Web and React

A plain `<video>` element does everything a MoveKit clip needs. The component below is React (works in Next.js as a client component); the same attributes work in any framework.

## Clip model and loaders

Import with `MOVEKIT_ASSETS_DIR=public/movekit`: the clips go into `public/movekit/` and are served from `/movekit/`, while `movekit/catalog.json` stays outside `public/`. The catalog lists every file the account licensed, so read it on the server or at build time and hand the client only the clips a page shows.

```ts
// lib/movekit-clips.ts (server only: a server component, a route handler or a build script)
import catalog from "@/movekit/catalog.json"

export interface MoveKitClip {
  id: string
  name: string
  video: string
  poster: string | null
}

// With MOVEKIT_ASSETS_DIR=public/movekit, each path reads "../public/movekit/<file>": the URL is /movekit/<file>.
const url = (relative: string) => `/movekit/${relative.split("/").pop()}`

export const clips: MoveKitClip[] = catalog.exercises
  .filter((entry) => entry.files.video?.path)
  .map((entry) => ({
    id: entry.id,
    name: entry.name,
    video: url(entry.files.video.path),
    poster: entry.files.poster?.path ? url(entry.files.poster.path) : null,
  }))

```

## Player

```tsx
// components/movekit-player.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import type { MoveKitClip } from "@/lib/movekit-clips"

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduce(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return reduce
}

export function MoveKitPlayer({ clip, className }: { clip: MoveKitClip; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const reduceMotion = usePrefersReducedMotion()

  // Play only while at least half of the player is on screen.
  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (reduceMotion) { video.pause(); return }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {})
        else video.pause()
      },
      { threshold: 0.5 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [reduceMotion])

  if (failed) {
    return clip.poster ? (
      <img src={clip.poster} alt={clip.name} className={className} />
    ) : (
      <div role="img" aria-label={clip.name} className={className} />
    )
  }

  return (
    <video
      ref={ref}
      src={clip.video}
      poster={clip.poster ?? undefined}
      muted
      loop
      playsInline
      preload={reduceMotion ? "none" : "metadata"}
      controls={reduceMotion}
      aria-label={clip.name}
      className={className}
      onError={() => {
        setFailed(true)
      }}
    />
  )
}
```

Why each attribute matters:

- `muted` and `playsInline` are what let browsers, including iOS Safari, start playback without a tap and keep it inline.
- `loop` repeats the clip. There is no `autoPlay`: the observer starts and stops playback, so off-screen clips never decode.
- With reduced motion the player shows the poster and native controls, so the user starts it.

## Long lists

Render posters in grids and lists, and mount `MoveKitPlayer` only for the selected or hovered item:

```tsx
<ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
  {clips.map((clip) => (
    <li key={clip.id}>
      <button type="button" onClick={() => setActive(clip.id)} aria-pressed={active === clip.id}>
        {active === clip.id ? (
          <MoveKitPlayer clip={clip} className="aspect-video w-full" />
        ) : clip.poster ? (
          <img src={clip.poster} alt={clip.name} loading="lazy" className="aspect-video w-full" />
        ) : (
          <span className="flex aspect-video w-full items-center justify-center">{clip.name}</span>
        )}
      </button>
    </li>
  ))}
</ul>
```

