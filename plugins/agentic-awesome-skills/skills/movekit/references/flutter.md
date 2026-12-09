# Flutter

Uses the video_player plugin with looping on, volume 0 and `mixWithOthers`.

```yaml
# pubspec.yaml
dependencies:
  video_player: ^2.9.0

flutter:
  assets:
    # Local files: list both folders, Flutter does not include subfolders on its own.
    - movekit/
    - movekit/assets/
```

## Clip model and loaders

```dart
import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

class MoveKitClip {
  const MoveKitClip({required this.id, required this.name, required this.video, required this.poster});

  final String id;
  final String name;

  /// A bundled asset key.
  final String video;
  final String? poster;
}

// Local files: the importer wrote movekit/.
Future<List<MoveKitClip>> loadBundledClips() async {
  final json = jsonDecode(await rootBundle.loadString('movekit/catalog.json')) as Map<String, dynamic>;
  return [
    for (final entry in (json['exercises'] as List).cast<Map<String, dynamic>>())
      if (entry['files']['video']?['path'] != null)
        MoveKitClip(
          id: entry['id'] as String,
          name: entry['name'] as String,
          video: 'movekit/${entry['files']['video']?['path']}',
          poster: entry['files']['poster']?['path'] == null ? null : 'movekit/${entry['files']['poster']?['path']}',
        ),
  ];
}

```

## Player

```dart
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

class MoveKitPlayer extends StatefulWidget {
  const MoveKitPlayer({super.key, required this.clip, this.active = true});

  final MoveKitClip clip;
  final bool active;

  @override
  State<MoveKitPlayer> createState() => _MoveKitPlayerState();
}

class _MoveKitPlayerState extends State<MoveKitPlayer> {
  late final VideoPlayerController _controller;
  bool _failed = false;
  bool _playing = false;
  bool _tapped = false;
  bool _reduceMotion = false;

  @override
  void initState() {
    super.initState();
    final options = VideoPlayerOptions(mixWithOthers: true);
    _controller = VideoPlayerController.asset(widget.clip.video, videoPlayerOptions: options);
    _controller.addListener(_onUpdate);
    _controller.setLooping(true);
    _controller.setVolume(0);
    _controller.initialize().then((_) {
      if (!mounted) return;
      setState(() {});
      _sync();
    }).catchError((Object _) => _fail());
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduceMotion = MediaQuery.disableAnimationsOf(context);
    _sync();
  }

  @override
  void didUpdateWidget(MoveKitPlayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _onUpdate() {
    final value = _controller.value;
    if (value.hasError && !_failed) {
      _fail();
    } else if (value.isPlaying != _playing && mounted) {
      setState(() => _playing = value.isPlaying);
    }
  }

  void _sync() {
    if (!_controller.value.isInitialized || _failed) return;
    if (widget.active && (!_reduceMotion || _tapped)) {
      _controller.play();
    } else {
      _controller.pause();
    }
  }

  void _fail() {
    if (!mounted || _failed) return;
    setState(() => _failed = true);
  }

  @override
  void dispose() {
    _controller.removeListener(_onUpdate);
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final value = _controller.value;
    return GestureDetector(
      onTap: () { _tapped = true; _sync(); },
      child: Semantics(
        label: widget.clip.name,
        image: true,
        child: AspectRatio(
          aspectRatio: 16 / 9,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (!_failed && value.isInitialized)
                FittedBox(
                  fit: BoxFit.contain,
                  child: SizedBox(width: value.size.width, height: value.size.height, child: VideoPlayer(_controller)),
                ),
              if (!_playing || _failed) MoveKitPoster(clip: widget.clip),
            ],
          ),
        ),
      ),
    );
  }
}

class MoveKitPoster extends StatelessWidget {
  const MoveKitPoster({super.key, required this.clip});

  final MoveKitClip clip;

  @override
  Widget build(BuildContext context) {
    final poster = clip.poster;
    final fallback = Center(child: Text(clip.name));
    if (poster == null) return fallback;
    return Image.asset(poster, fit: BoxFit.contain, errorBuilder: (context, error, stack) => fallback);
  }
}
```

- `MediaQuery.disableAnimationsOf` is Flutter's reduced motion signal; the poster stays until a tap.
- `mixWithOthers: true` and volume 0 keep the user's music playing.

## Long lists

Show `MoveKitPoster` in every row and build a `MoveKitPlayer` only for the selected one:

```dart
ListView.builder(
  itemCount: clips.length,
  itemBuilder: (context, index) {
    final clip = clips[index];
    return GestureDetector(
      key: ValueKey(clip.id),
      onTap: () => setState(() => selectedId = clip.id),
      child: AspectRatio(
        aspectRatio: 16 / 9,
        child: clip.id == selectedId ? MoveKitPlayer(clip: clip) : MoveKitPoster(clip: clip),
      ),
    );
  },
)
```
