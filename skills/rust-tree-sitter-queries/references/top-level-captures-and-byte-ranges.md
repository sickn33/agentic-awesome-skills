# Verify top-level captures and UTF-8 byte ranges

Save the two blocks as `Cargo.toml` and `src/main.rs` in a clean scratch directory. With dependencies in the local Cargo cache, run `cargo generate-lockfile --offline` and `cargo run --locked --offline`. If necessary, use `cargo fetch` from the project's trusted registry before the offline run.

The top-level functions are `météo` and `tail`. The source also contains a nested function and text that looks like Rust inside a comment and a string.

```toml
[package]
name = "tree-sitter-query-check"
version = "0.1.0"
edition = "2024"

[dependencies]
tree-sitter = "=0.27.2"
tree-sitter-rust = "=0.24.2"
```

```rust
use std::ops::Range;
use tree_sitter::{Node, Parser, Query, QueryCursor, StreamingIterator};

const SOURCE: &str = concat!(
    "// café: fn ignored() {}\r\n",
    "fn météo() {\r\n",
    "    let _text = \"fn string_decoy() {}\";\r\n",
    "    fn nested() {}\r\n",
    "}\r\n",
    "fn tail() {}\r\n",
);

fn declarations<'src>(
    query: &Query,
    root: Node<'_>,
    source: &'src str,
) -> Vec<(&'src str, Range<usize>, Range<usize>)> {
    let mut cursor = QueryCursor::new();
    let name_index = query.capture_index_for_name("name").unwrap();
    let def_index = query.capture_index_for_name("definition").unwrap();
    let mut matches = cursor.matches(query, root, source.as_bytes());
    let mut result = Vec::new();

    while let Some(hit) = matches.next() {
        let captures = hit.captures();
        let name = captures.iter().find(|capture| capture.index == name_index).unwrap().node;
        let def = captures.iter().find(|capture| capture.index == def_index).unwrap().node;
        result.push((
            name.utf8_text(source.as_bytes()).unwrap(),
            name.byte_range(),
            def.byte_range(),
        ));
    }
    result.sort_by_key(|(_, name_bytes, _)| name_bytes.start);
    result
}

fn main() {
    let language = tree_sitter_rust::LANGUAGE.into();
    let mut parser = Parser::new();
    parser.set_language(&language).unwrap();
    let tree = parser.parse(SOURCE, None).unwrap();
    let root = tree.root_node();
    assert!(!root.has_error());

    let unrestricted =
        Query::new(&language, "(function_item name: (identifier) @name) @definition").unwrap();
    let file_level = Query::new(
        &language,
        "(source_file (function_item name: (identifier) @name) @definition)",
    )
    .unwrap();

    let all = declarations(&unrestricted, root, SOURCE);
    let top = declarations(&file_level, root, SOURCE);
    let all_names: Vec<_> = all.iter().map(|(name, _, _)| *name).collect();
    let top_names: Vec<_> = top.iter().map(|(name, _, _)| *name).collect();
    assert_eq!(all_names, ["météo", "nested", "tail"]);
    assert_eq!(top_names, ["météo", "tail"]);

    for (name, name_bytes, def_bytes) in &top {
        let start = SOURCE.find(name).unwrap();
        assert_eq!(name_bytes.clone(), start..start + name.len());
        assert_eq!(SOURCE.get(name_bytes.clone()), Some(*name));
        assert!(def_bytes.start < name_bytes.start && name_bytes.end < def_bytes.end);
        assert!(SOURCE[def_bytes.clone()].starts_with(&format!("fn {name}()")));
    }
    let first_range = &top[0].1;
    let char_slice: String = SOURCE.chars().skip(first_range.start).take(first_range.len()).collect();
    assert_ne!(char_slice, top[0].0);

    let malformed = parser.parse("fn unfinished(", None).unwrap();
    assert!(malformed.root_node().has_error());
    println!(
        "all={all_names:?}; file_level={top_names:?}; first_bytes={first_range:?}; char_slice={char_slice:?}; syntax_error=true"
    );
}
```

The fixture sorts by source byte offset for reporting and checks every captured name. The unrestricted query returns `nested` as well as the two file-level names. The narrower query returns only the file-level names and matches their exact byte ranges. Treating the first range as a count of characters returns a different string.
