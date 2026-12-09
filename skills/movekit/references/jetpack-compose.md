# Android and Jetpack Compose

Uses Media3 ExoPlayer with `REPEAT_MODE_ONE`, a `PlayerView` with no controller, and Coil for posters.

```kotlin
// app/build.gradle.kts
dependencies {
    implementation("androidx.media3:media3-exoplayer:<latest>")
    implementation("androidx.media3:media3-ui:<latest>")
    implementation("io.coil-kt:coil-compose:<latest>")
}
```

## Clip model and loaders

```kotlin
import android.content.Context
import org.json.JSONObject

data class MoveKitClip(val id: String, val name: String, val video: String, val poster: String?)

// Set MOVEKIT_IMPORT_DIR=app/src/main/assets/movekit to bundle the default movekit/ output.
fun loadBundledClips(context: Context): List<MoveKitClip> {
    val text = context.assets.open("movekit/catalog.json").bufferedReader().use { it.readText() }
    val items = JSONObject(text).getJSONArray("exercises")
    return (0 until items.length()).mapNotNull { index ->
        val entry = items.getJSONObject(index)
        val files = entry.getJSONObject("files")
        val video = files.optJSONObject("video") ?: return@mapNotNull null
        val poster = files.optJSONObject("poster")
        MoveKitClip(
            id = entry.getString("id"),
            name = entry.getString("name"),
            video = "asset:///movekit/" + video.getString("path"),
            poster = poster?.let { "file:///android_asset/movekit/" + it.getString("path") },
        )
    }
}

```

## Player

```kotlin
import android.provider.Settings
import android.util.Log
import androidx.annotation.OptIn
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.AudioAttributes
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import coil.compose.AsyncImage

@OptIn(UnstableApi::class)
@Composable
fun MoveKitPlayer(clip: MoveKitClip, modifier: Modifier = Modifier, active: Boolean = true) {
    val context = LocalContext.current
    val reduceMotion = remember {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
    var tapped by remember { mutableStateOf(false) }
    var failed by remember(clip.id) { mutableStateOf(false) }
    var playing by remember(clip.id) { mutableStateOf(false) }

    val player = remember(clip.video) {
        ExoPlayer.Builder(context).build().apply {
            setMediaItem(MediaItem.fromUri(clip.video))
            repeatMode = Player.REPEAT_MODE_ONE
            volume = 0f
            setAudioAttributes(AudioAttributes.DEFAULT, /* handleAudioFocus = */ false)
            prepare()
        }
    }

    DisposableEffect(player) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(isPlaying: Boolean) { playing = isPlaying }
            override fun onPlayerError(error: PlaybackException) {
                failed = true
                Log.w("MoveKit", "Exercise ${clip.id} failed to play.", error)
            }
        }
        player.addListener(listener)
        onDispose {
            player.removeListener(listener)
            player.release()
        }
    }

    LaunchedEffect(player, active, tapped, failed, reduceMotion) {
        player.playWhenReady = active && !failed && (!reduceMotion || tapped)
    }

    Box(modifier.aspectRatio(16f / 9f).clickable { tapped = true }.semantics { contentDescription = clip.name }) {
        if (!failed) {
            AndroidView(
                factory = { viewContext ->
                    PlayerView(viewContext).apply {
                        useController = false
                        this.player = player
                        setShutterBackgroundColor(android.graphics.Color.TRANSPARENT)
                    }
                },
                modifier = Modifier.matchParentSize(),
            )
        }
        if (!playing || failed) {
            if (clip.poster != null) {
                AsyncImage(model = clip.poster, contentDescription = null, modifier = Modifier.matchParentSize())
            } else {
                Text(clip.name, Modifier.align(Alignment.Center))
            }
        }
    }
}
```

- `volume = 0f` and `handleAudioFocus = false` keep the user's music playing.
- With the system animation scale at 0 (Android's reduced motion), the poster stays until a tap.

## Long lists

Compose a player only for the first fully visible row:

```kotlin
val listState = rememberLazyListState()
val activeIndex by remember {
    derivedStateOf {
        val layout = listState.layoutInfo
        layout.visibleItemsInfo.firstOrNull {
            it.offset >= layout.viewportStartOffset && it.offset + it.size <= layout.viewportEndOffset
        }?.index
    }
}

LazyColumn(state = listState) {
    itemsIndexed(clips, key = { _, clip -> clip.id }) { index, clip ->
        if (index == activeIndex) {
            MoveKitPlayer(clip)
        } else {
            AsyncImage(model = clip.poster, contentDescription = clip.name, modifier = Modifier.aspectRatio(16f / 9f))
        }
    }
}
```
