# Keep file values unless overridden

The built-in defaults are four workers and color disabled. A synthetic file configuration sets eight workers and color enabled. When options are omitted, a getter-only merge still receives both parser defaults and applies them over the file.

The source-aware merge uses parser values from explicit flags first. It uses file values when flags are omitted, with built-in values as the last fallback. The fixture also passes `--workers 4 --color false` deliberately, which overrides the file even though both values equal the built-in defaults.

Create a scratch directory with a `src` subdirectory. Save the two blocks as `Cargo.toml` and `src/main.rs`.

```toml
[package]
name = "clap-config-precedence-example"
version = "0.1.0"
edition = "2021"

[dependencies]
clap = "=4.6.10"
```

```rust
use clap::{parser::ValueSource, value_parser, Arg, ArgMatches, Command};

#[derive(Debug, PartialEq, Eq)]
struct Config {
    workers: u16,
    color: bool,
}

fn command() -> Command {
    Command::new("fixture")
        .arg(
            Arg::new("workers")
                .long("workers")
                .value_parser(value_parser!(u16))
                .default_value("4"),
        )
        .arg(
            Arg::new("color")
                .long("color")
                .value_parser(value_parser!(bool))
                .default_value("false"),
        )
}

fn parsed<T: Copy + Send + Sync + 'static>(matches: &ArgMatches, id: &str) -> T {
    *matches
        .get_one::<T>(id)
        .expect("fixture declares a default")
}

#[derive(Default)]
struct FileConfig {
    workers: Option<u16>,
    color: Option<bool>,
}

fn naive(matches: &ArgMatches, file: &FileConfig) -> Config {
    Config {
        workers: matches
            .get_one::<u16>("workers")
            .copied()
            .or(file.workers)
            .unwrap_or(4),
        color: matches
            .get_one::<bool>("color")
            .copied()
            .or(file.color)
            .unwrap_or(false),
    }
}

fn merged_value<T: Copy + Send + Sync + 'static>(
    matches: &ArgMatches,
    id: &str,
    file: Option<T>,
) -> T {
    let parser_value = parsed(matches, id);
    if matches.value_source(id) == Some(ValueSource::CommandLine) {
        parser_value
    } else {
        file.unwrap_or(parser_value)
    }
}

fn resolve(matches: &ArgMatches, file: &FileConfig) -> Config {
    Config {
        workers: merged_value(matches, "workers", file.workers),
        color: merged_value(matches, "color", file.color),
    }
}

fn main() {
    let loaded = FileConfig {
        workers: Some(8),
        color: Some(true),
    };
    let file_values = Config {
        workers: 8,
        color: true,
    };
    let defaults = Config {
        workers: 4,
        color: false,
    };

    let omitted = command().try_get_matches_from(["fixture"]).unwrap();
    assert!(omitted.contains_id("workers"));
    assert_eq!(
        omitted.value_source("workers"),
        Some(ValueSource::DefaultValue)
    );
    assert_eq!(naive(&omitted, &loaded), defaults);
    assert_eq!(resolve(&omitted, &loaded), file_values);
    assert_eq!(resolve(&omitted, &FileConfig::default()), defaults);

    let explicit = command()
        .try_get_matches_from(["fixture", "--workers", "4", "--color", "false"])
        .unwrap();
    assert_eq!(
        explicit.value_source("workers"),
        Some(ValueSource::CommandLine)
    );
    assert_eq!(
        explicit.value_source("color"),
        Some(ValueSource::CommandLine)
    );
    assert_eq!(resolve(&explicit, &loaded), defaults);

    let partial = command()
        .try_get_matches_from(["fixture", "--workers", "6"])
        .unwrap();
    assert_eq!(
        resolve(&partial, &loaded),
        Config {
            workers: 6,
            color: true
        }
    );
    assert!(command()
        .try_get_matches_from(["fixture", "--workers", "bad"])
        .is_err());

    println!("verified omitted arguments, explicit defaults, and a partial override");
}
```

Run the following from the scratch directory. Omit `--offline` when the pinned dependencies need to be fetched.

```text
cargo generate-lockfile --offline
cargo run --locked --offline
```

A successful run checks the omitted, explicit, and partial override cases. It also verifies the fallback when the file lacks both settings and rejects an invalid explicit worker count.
