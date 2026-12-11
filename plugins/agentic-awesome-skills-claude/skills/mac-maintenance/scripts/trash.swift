// Move one approved regular file to the macOS Trash, or restore to a vacant path.
import Foundation
import Darwin

struct Refusal: LocalizedError {
    let errorDescription: String?
    init(_ reason: String) { errorDescription = reason }
}
func token(_ url: URL) throws -> String {
    var s = stat()
    guard lstat(url.path, &s) == 0, (s.st_mode & S_IFMT) == S_IFREG else {
        throw Refusal("Expected an existing regular file")
    }
    return "\(s.st_dev):\(s.st_ino):\(s.st_size):\(s.st_mtimespec.tv_sec):\(s.st_mtimespec.tv_nsec):\(s.st_ctimespec.tv_sec):\(s.st_ctimespec.tv_nsec)"
}
// Apply the same policy to the requested spelling and its physical parent.
func authorize(_ url: URL) throws {
    let home = FileManager.default.homeDirectoryForCurrentUser.resolvingSymlinksInPath()
    let parent = url.deletingLastPathComponent()
    let physical = parent.resolvingSymlinksInPath().appendingPathComponent(url.lastPathComponent)
    guard url.standardizedFileURL.path == physical.path,
          physical.path.hasPrefix(home.path + "/") else {
        throw Refusal("Outside home or indirect path")
    }
    let parts = physical.pathComponents.dropFirst(home.pathComponents.count).map { $0.lowercased() }
    let protected = [".ssh", ".aws", ".gnupg", ".codex", ".git", ".trash", ".kube",
                     ".config", ".docker", ".password-store", ".claude"]
    let sensitiveSuffixes = [".app", ".photoslibrary", ".keychain-db", ".pem", ".p12", ".kdbx", ".sqlite", ".db", ".icloud"]
    guard !parts.contains(where: { part in
        protected.contains(part) || part.hasPrefix(".codex-") || part == ".env" || part.hasPrefix(".env.") ||
        sensitiveSuffixes.contains(where: { part.hasSuffix($0) })
    }) else { throw Refusal("Protected data") }
    if parts.first == "library" && !["caches", "logs"].contains(parts.dropFirst().first ?? "") {
        throw Refusal("Protected Library data")
    }
    var dir = parent
    while dir.path != home.path {
        if FileManager.default.fileExists(atPath: dir.appendingPathComponent(".git").path) {
            throw Refusal("Inside a repository")
        }
        dir.deleteLastPathComponent()
    }
}
func checkUserExclusions(_ url: URL) throws {
    let home = FileManager.default.homeDirectoryForCurrentUser
    let rules = home.appendingPathComponent("Library/Application Support/mac-disk-search/keep-paths.txt")
    var info = stat()
    if lstat(rules.path, &info) != 0 {
        if errno == ENOENT { return }
        throw Refusal("Cannot verify user exclusions")
    }
    guard (info.st_mode & S_IFMT) == S_IFREG, info.st_size <= 1048576 else {
        throw Refusal("Expected regular exclusion file under 1 MiB")
    }
    let contents = try String(contentsOf: rules, encoding: .utf8)
    for line in contents.components(separatedBy: .newlines) {
        let value = line.trimmingCharacters(in: .whitespaces)
        if value.isEmpty || value.hasPrefix("#") { continue }
        guard value.hasPrefix("/") || value.hasPrefix("~/") else { throw Refusal("Invalid user exclusion") }
        let expanded = (value as NSString).expandingTildeInPath
        let base = URL(fileURLWithPath: expanded).standardizedFileURL.path.lowercased()
        let selected = url.standardizedFileURL.path.lowercased()
        if base == "/" || selected == base || selected.hasPrefix(base + "/") {
            throw Refusal("User-protected path")
        }
    }
}
func previewToken(_ url: URL, _ id: String) -> String {
    return Data(url.path.utf8).base64EncodedString() + "|" + id
}

func requireClosed(_ url: URL) throws {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/usr/sbin/lsof")
    process.arguments = ["-nP", "-t", "--", url.path]
    process.standardOutput = FileHandle.nullDevice
    let errors = Pipe()
    process.standardError = errors
    try process.run()
    let diagnostics = errors.fileHandleForReading.readDataToEndOfFile()
    process.waitUntilExit()
    guard process.terminationStatus == 1, diagnostics.isEmpty else {
        throw Refusal("File open or open-file check inconclusive")
    }
}

func requireDuplicate(_ file: URL, _ keeper: URL) throws {
    let a = try token(file), b = try token(keeper)
    guard a.split(separator: ":").prefix(2) != b.split(separator: ":").prefix(2) else {
        throw Refusal("Keeper is the same inode")
    }
    for path in [file, keeper] {
        var info = stat()
        guard lstat(path.path, &info) == 0, info.st_flags & UInt32(SF_DATALESS) == 0 else {
            throw Refusal("Cloud placeholder or unreadable file")
        }
    }
    let lhs = try FileHandle(forReadingFrom: file)
    defer { try? lhs.close() }
    let rhs = try FileHandle(forReadingFrom: keeper)
    defer { try? rhs.close() }
    while true {
        let x = try lhs.read(upToCount: 1048576) ?? Data()
        let y = try rhs.read(upToCount: 1048576) ?? Data()
        guard x == y else { throw Refusal("Keeper contents differ") }
        if x.isEmpty { break }
    }
    guard try token(file) == a, try token(keeper) == b else { throw Refusal("Copies changed") }
}

func run(_ args: [String]) throws {
    guard args.count >= 2, args[1].hasPrefix("/") else { throw Refusal("Expected action and absolute path") }
    let url = URL(fileURLWithPath: args[1])
    let current = try token(url)
    switch (args[0], args.count) {
    case ("preview", 2):
        try authorize(url)
        try checkUserExclusions(url)
        print(previewToken(url, current))
    case ("trash", 3), ("trash-duplicate", 4):
        try authorize(url)
        guard args[2] == previewToken(url, current) else { throw Refusal("File changed since preview") }
        let manager = FileManager.default
        let journal = manager.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/mac-disk-search/Receipts")
        guard journal.standardizedFileURL.path == journal.resolvingSymlinksInPath().path else {
            throw Refusal("Indirect receipt directory")
        }
        try manager.createDirectory(at: journal, withIntermediateDirectories: true,
                                    attributes: [.posixPermissions: 0o700])
        let lock = open(journal.appendingPathComponent(".lock").path, O_RDWR | O_CREAT | O_NOFOLLOW, 0o600)
        guard lock >= 0 else { throw Refusal("Cannot lock cleanup journal") }
        defer { close(lock) }
        guard flock(lock, LOCK_EX | LOCK_NB) == 0 else { throw Refusal("Another cleanup is in progress") }
        try checkUserExclusions(url)
        try requireClosed(url)
        if args[0] == "trash-duplicate" {
            guard args[3].hasPrefix("/") else { throw Refusal("Expected absolute keeper path") }
            try requireDuplicate(url, URL(fileURLWithPath: args[3]))
        }
        let receipt = journal.appendingPathComponent(UUID().uuidString + ".json")
        let pending = ["state": "pending", "original": url.path, "preview_token": current]
        let payload = try JSONEncoder().encode(pending)
        guard manager.createFile(atPath: receipt.path, contents: payload, attributes: [.posixPermissions: 0o600]) else {
            throw Refusal("Could not persist intent")
        }
        guard try token(url) == current else { throw Refusal("File changed; inspect pending receipt") }
        var dest: NSURL?
        try FileManager.default.trashItem(at: url, resultingItemURL: &dest)
        guard let path = dest?.path else { throw Refusal("Moved to Trash, destination unavailable") }
        let result = ["state": "trashed", "receipt": receipt.path, "original": url.path, "trashed": path,
                      "token": try token(URL(fileURLWithPath: path))]
        try JSONEncoder().encode(result).write(to: receipt, options: .atomic)
        try manager.setAttributes([.posixPermissions: 0o600], ofItemAtPath: receipt.path)
        print(String(decoding: try JSONEncoder().encode(result), as: UTF8.self))
    case ("restore", 4):
        guard args[2] == current, args[3].hasPrefix("/") else { throw Refusal("Invalid restore receipt") }
        let trash = try FileManager.default.url(for: .trashDirectory, in: .userDomainMask,
                                                appropriateFor: url, create: false)
        guard url.deletingLastPathComponent().resolvingSymlinksInPath().path == trash.resolvingSymlinksInPath().path else {
            throw Refusal("Expected an item in the user's Trash")
        }
        try authorize(URL(fileURLWithPath: args[3]))
        guard renamex_np(url.path, args[3], UInt32(RENAME_EXCL)) == 0 else {
            throw Refusal("Restore refused: \(String(cString: strerror(errno)))")
        }
        print(args[3])
    default: throw Refusal("Use preview PATH, trash PATH TOKEN, or restore TRASHED TOKEN ORIGINAL")
    }
}
do { try run(Array(CommandLine.arguments.dropFirst())) }
catch { fputs("\(error.localizedDescription)\n", stderr); exit(1) }
