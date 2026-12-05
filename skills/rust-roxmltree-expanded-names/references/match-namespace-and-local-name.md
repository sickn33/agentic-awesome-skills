# Match XML namespace and local name in roxmltree

Run in an empty Cargo project. The first two entries share a namespace URI through different prefixes. Other entries use a foreign URI, clear the default namespace, or rebind the report prefix. A report entry also has an ID field in the wrong namespace.

Save as `Cargo.toml`.

```toml
[package]
name = "roxmltree-expanded-name-example"
version = "0.1.0"
edition = "2021"

[dependencies]
roxmltree = "=0.21.2"
```

Save as `src/main.rs`.

```rust
use roxmltree::{Document, Node};

const REPORT: &str = "urn:example:report";
const META: &str = "urn:example:meta";

const INPUT: &str = r#"
<feed xmlns="urn:example:report"
      xmlns:r="urn:example:report"
      xmlns:m="urn:example:meta"
      xmlns:o="urn:example:other">
    <entry m:id="a" id="display-a"/>
    <r:entry m:id="b" id="display-b"/>
    <m:entry m:id="foreign"/>
    <entry xmlns="" m:id="unqualified"/>
    <r:entry xmlns:r="urn:example:other" m:id="rebound"/>
    <r:entry o:id="wrong-attribute" id="plain-only"/>
</feed>
"#;

fn unqualified_id<'a, 'input>(node: Node<'a, 'input>) -> Option<&'a str> {
    node.attributes()
        .find(|attribute| attribute.namespace().is_none() && attribute.name() == "id")
        .map(|attribute| attribute.value())
}

fn main() -> Result<(), roxmltree::Error> {
    let document = Document::parse(INPUT)?;
    let local_ids: Vec<_> = document
        .descendants()
        .filter(|node| node.has_tag_name("entry"))
        .filter_map(|node| node.attribute((META, "id")))
        .collect();
    assert_eq!(local_ids, ["a", "b", "foreign", "unqualified", "rebound"]);

    let entries: Vec<_> = document
        .descendants()
        .filter(|node| node.has_tag_name((REPORT, "entry")))
        .collect();
    let ids: Vec<_> = entries
        .iter()
        .map(|node| node.attribute((META, "id")))
        .collect();
    assert_eq!(ids, [Some("a"), Some("b"), None]);
    assert_eq!(entries[0].attribute("id"), Some("a"));
    assert_eq!(unqualified_id(entries[0]), Some("display-a"));
    assert_eq!(entries[0].attribute((REPORT, "id")), None);
    assert_eq!(unqualified_id(entries[2]), Some("plain-only"));

    println!("Qualified matching kept both report aliases and separated the attribute namespaces");
    Ok(())
}
```

Run `cargo run`. The local-name selector reads five IDs, including three from unrelated namespaces. The qualified selector returns IDs `a` and `b` and a missing metadata ID on the final report entry. A bare attribute lookup sees the first matching local name in this fixture. The explicit unqualified check returns the display label.
