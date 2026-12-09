# iOS and SwiftUI

Uses `AVQueuePlayer` with `AVPlayerLooper` to repeat the clip, drawn by an `AVPlayerLayer` with no controls. iOS 15 or newer.

## Clip model and loaders

```swift
import Foundation

struct MoveKitClip: Identifiable {
    let id: String
    let name: String
    let video: URL
    let poster: URL?
}

// Local files: Resources/movekit added to the app target as a folder reference.
private struct MoveKitCatalog: Decodable {
    struct File: Decodable { let path: String }
    struct Files: Decodable { let video: File?; let poster: File? }
    struct Entry: Decodable { let id: String; let name: String; let files: Files }
    let exercises: [Entry]
}

func loadBundledClips() -> [MoveKitClip] {
    guard let folder = Bundle.main.url(forResource: "movekit", withExtension: nil),
          let data = try? Data(contentsOf: folder.appendingPathComponent("catalog.json")),
          let catalog = try? JSONDecoder().decode(MoveKitCatalog.self, from: data) else { return [] }
    return catalog.exercises.compactMap { entry in
        guard let video = entry.files.video?.path else { return nil }
        return MoveKitClip(id: entry.id, name: entry.name,
                           video: folder.appendingPathComponent(video),
                           poster: entry.files.poster.map { folder.appendingPathComponent($0.path) })
    }
}

```

## Player

```swift
import AVFoundation
import SwiftUI
import UIKit

@MainActor
final class LoopingPlayer: ObservableObject {
    let player = AVQueuePlayer()
    @Published private(set) var isPlaying = false
    @Published private(set) var failed = false
    private let looper: AVPlayerLooper
    private var observations: [NSKeyValueObservation] = []

    init(url: URL) {
        player.isMuted = true
        player.preventsDisplaySleepDuringVideoPlayback = false
        looper = AVPlayerLooper(player: player, templateItem: AVPlayerItem(url: url))
        observations.append(player.observe(\.timeControlStatus) { [weak self] player, _ in
            let playing = player.timeControlStatus == .playing
            Task { @MainActor in self?.isPlaying = playing }
        })
        observations.append(looper.observe(\.status) { [weak self] looper, _ in
            let failed = looper.status == .failed
            Task { @MainActor in if failed { self?.failed = true } }
        })
    }

    func play() { player.play() }
    func pause() { player.pause() }
}

final class PlayerUIView: UIView {
    override static var layerClass: AnyClass { AVPlayerLayer.self }
    var playerLayer: AVPlayerLayer { layer as! AVPlayerLayer }
}

struct PlayerLayerView: UIViewRepresentable {
    let player: AVPlayer
    func makeUIView(context: Context) -> PlayerUIView {
        let view = PlayerUIView()
        view.playerLayer.player = player
        view.playerLayer.videoGravity = .resizeAspect
        return view
    }
    func updateUIView(_ view: PlayerUIView, context: Context) { view.playerLayer.player = player }
}

struct PosterView: View {
    let url: URL?
    let name: String
    var body: some View {
        if let url, url.isFileURL, let image = UIImage(contentsOfFile: url.path) {
            Image(uiImage: image).resizable().scaledToFit()
        } else {
            Text(name).font(.footnote).foregroundStyle(.secondary)
        }
    }
}

struct MoveKitPlayerView: View {
    let clip: MoveKitClip
    let active: Bool
    @StateObject private var model: LoopingPlayer
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var tapped = false

    init(clip: MoveKitClip, active: Bool = true) {
        self.clip = clip
        self.active = active
        _model = StateObject(wrappedValue: LoopingPlayer(url: clip.video))
    }

    var body: some View {
        ZStack {
            PosterView(url: clip.poster, name: clip.name)
            if !model.failed {
                PlayerLayerView(player: model.player).opacity(model.isPlaying ? 1 : 0)
            }
        }
        .aspectRatio(16.0 / 9.0, contentMode: .fit)
        .accessibilityElement()
        .accessibilityLabel(clip.name)
        .onTapGesture { tapped = true; update() }
        .onAppear(perform: update)
        .onDisappear { model.pause() }
        .onChange(of: active) { _ in update() }
        .onChange(of: reduceMotion) { _ in update() }

    }

    private func update() {
        if active && !model.failed && (!reduceMotion || tapped) { model.play() } else { model.pause() }
    }
}
```

Set the audio session once at launch so a muted clip never stops the user's music:

```swift
try? AVAudioSession.sharedInstance().setCategory(.ambient, options: [.mixWithOthers])
```

## Long lists

Show `PosterView` in every row and create a `MoveKitPlayerView` only for the selected row, so at most one player exists:

```swift
List(clips) { clip in
    Group {
        if clip.id == selectedId {
            MoveKitPlayerView(clip: clip)
        } else {
            PosterView(url: clip.poster, name: clip.name).aspectRatio(16.0 / 9.0, contentMode: .fit)
        }
    }
    .onTapGesture { selectedId = clip.id }
}
```
