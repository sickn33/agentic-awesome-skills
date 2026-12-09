# React Native and Expo

Uses `expo-video` (Expo SDK 52 or newer; it also works in bare React Native with `expo` modules installed). Install it with `npx expo install expo-video`.

## Clip model

```ts
// movekit/clips.ts
import type { VideoSource } from "expo-video"

export interface MoveKitClip {
  id: string
  name: string
  /** A bundled require() asset. */
  video: VideoSource
  poster: number | null
}
```

## Bundled files

Metro needs a literal `require()` per file, so generate a module from the catalog after every import. Run it from the project root:

```js
// tools/movekit-assets.mjs
import { readFileSync, writeFileSync } from "node:fs"

const catalog = JSON.parse(readFileSync("movekit/catalog.json", "utf8"))
const file = (relative) => `require(${JSON.stringify(`./movekit/${relative}`)})`
const rows = catalog.exercises
  .filter((entry) => entry.files.video?.path)
  .map((entry) => `  { id: ${JSON.stringify(entry.id)}, name: ${JSON.stringify(entry.name)}, video: ${file(entry.files.video?.path)}, poster: ${entry.files.poster?.path ? file(entry.files.poster?.path) : "null"} },`)

writeFileSync(
  "movekit-assets.ts",
  `// Generated from movekit/catalog.json by tools/movekit-assets.mjs. Do not edit.\nimport type { MoveKitClip } from "./movekit/clips"\n\nexport const clips: MoveKitClip[] = [\n${rows.join("\n")}\n]\n`,
)
```

Bundling every clip grows the app binary. Import only the exercises the app uses.

## Player

```tsx
// movekit/player.tsx
import { useEffect, useState } from "react"
import { AccessibilityInfo, Image, Pressable, StyleSheet, Text } from "react-native"
import { useEvent } from "expo"
import { useVideoPlayer, VideoView } from "expo-video"
import type { MoveKitClip } from "./clips"

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce)
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce)
    return () => subscription.remove()
  }, [])
  return reduce
}

export function MoveKitPlayer({ clip, active = true }: { clip: MoveKitClip; active?: boolean }) {
  const reduceMotion = useReduceMotion()
  const [tapped, setTapped] = useState(false)
  const player = useVideoPlayer(clip.video, (instance) => {
    instance.loop = true
    instance.muted = true
    instance.audioMixingMode = "mixWithOthers"
  })
  const { status } = useEvent(player, "statusChange", { status: player.status })
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing })
  const failed = status === "error"
  const shouldPlay = active && !failed && (!reduceMotion || tapped)

  useEffect(() => {
    if (shouldPlay) player.play()
    else player.pause()
  }, [shouldPlay, player])

  const poster = clip.poster
  return (
    <Pressable onPress={() => setTapped(true)} accessibilityRole="image" accessibilityLabel={clip.name} style={styles.frame}>
      {!failed && <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls={false} contentFit="contain" />}
      {(!isPlaying || failed) && (poster ? <Image source={poster} style={StyleSheet.absoluteFill} resizeMode="contain" /> : <Text>{clip.name}</Text>)}
    </Pressable>
  )
}

const styles = StyleSheet.create({ frame: { width: "100%", aspectRatio: 16 / 9 } })
```

- The poster sits on top until the clip is playing, so there is never a black frame.
- With reduced motion the poster stays until the user taps.
- `audioMixingMode: "mixWithOthers"` keeps the user's music playing.

## Long lists

Mount a player only for the item that is fully visible; every other row shows its poster:

```tsx
import { useRef, useState } from "react"
import { FlatList, Image, type ViewToken } from "react-native"

export function ExerciseList({ clips }: { clips: MoveKitClip[] }) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    setActiveId((viewableItems[0]?.item as MoveKitClip | undefined)?.id ?? null)
  }).current

  return (
    <FlatList
      data={clips}
      keyExtractor={(clip) => clip.id}
      viewabilityConfig={{ itemVisiblePercentThreshold: 80 }}
      onViewableItemsChanged={onViewableItemsChanged}
      renderItem={({ item }) =>
        item.id === activeId ? (
          <MoveKitPlayer clip={item} />
        ) : (
          <Image source={item.poster ?? undefined} style={{ width: "100%", aspectRatio: 16 / 9 }} />
        )
      }
    />
  )
}
```
