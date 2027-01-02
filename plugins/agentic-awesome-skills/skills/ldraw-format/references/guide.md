# ldraw-format

## Colours (PDF pp.68–70, 84–87)

Choose codes with `./ldraw-agent colours 'blue'`. LDraw codes are not BrickLink, LEGO Element ID or RGB values.

- `16` **inherits the referring record's colour**; use it inside reusable submodels and colour the parent placements explicitly until every visible leaf resolves.
- `24` is the **edge colour of the current colour**, for type 2/5 edges only: never on type 1 placements.
- `0x2RRGGBB` is opaque direct RGB (uppercase hex): valid, but prefer palette codes. A renderable colour does not mean LEGO made that part in it.
- Custom `!COLOUR` definitions scope through the defining file and descendants and must not redefine 16/24; the checker flags local definitions for external review.

## MPD structure (PDF pp.125–127)

```text
0 FILE example-main.ldr
0 Example with a red reusable assembly
0 Name: example-main.ldr
0 Author: Generated for this workspace
0 !LDRAW_ORG Model
1 4 0 0 0 1 0 0 0 1 0 0 0 1 example-module.ldr
0 NOFILE
0 FILE example-module.ldr
0 Reusable colourable brick
0 Name: example-module.ldr
0 Author: Generated for this workspace
0 !LDRAW_ORG Model
1 16 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat
0 NOFILE
```

- The first block is the main model; later blocks appear only through references, in any order. `FILE` names are unique ignoring case and must not collide with official parts or primitives (`stud.dat` included). Subpart (`s\3001s01.dat`) and primitive (`48\...`) paths belong inside part definitions, never as substitute bricks.
- `NOFILE` is optional at a block's end, required before trailing non-LDraw content. Text before the first block is discarded; geometry there is an error. `!DATA` blocks with `0 !:` base64 lines are outside this tool's supported profile.
- `0 STEP` **ends** a building step. Steps inside submodels are local; the parent's reference installs the whole subassembly.
- The example header above is generic, not delivery-ready: the Nova delivery profile for authorized AI-generated sections requires the `[AI-GENERATED] ` title prefix, `0 Author:`, `0 !LICENSE CC-BY-NC` plus its comment line, and `0 !KEYWORDS AI, AI-generated` in each generated section ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)).

Apply this profile only with permission to use those terms. If permission is missing, leave the model as a private draft. AAS clarified this scope on 2027-01-01.

## BFC and other metadata (PDF pp.94–98)

- BFC controls winding and back-face culling, not connectivity. At most one `CERTIFY [CCW|CW]` / `NOCERTIFY` before operational lines. `INVERTNEXT` applies only to the immediately following subfile record (blank lines allowed, no comment in between); it is for part construction, never complete physical parts.
- Keep titles, `Name:`, `Author:` and `!LDRAW_ORG Model` accurate. Preserve licences and authors on copied OMR or unofficial blocks; never label new work official, invent release tags or assert someone else's licence. The builder omits `!LICENSE` unless the plan supplies an authorized value.

## Dimensions and origins (PDF p.63, p.143)

| Quantity | LDU |
|---|---:|
| Stud grid pitch / brick unit width | 20 |
| Brick body height | 24 |
| Plate body height | 8 |
| Stud diameter | 12 |
| Stud height | 4 |
| Approximate millimetres per LDU | 0.4 |

A typical studded part's origin is the centre of its top stud group at the base of the studs (Y=0), the body extending toward +Y. Hinge origins often lie on the rotation axis. These are conventions: check the real part with `./ldraw-agent part CODE`, especially slopes, wheels, hinges, minifigures, brackets and asymmetric parts.

## Specification source map

`./ldraw-agent spec --page 65` returns a page; `./ldraw-agent spec 'INVERTNEXT'` searches all pages (case-insensitive AND terms). Page numbers are 1-based PDF pages. The PDF is authoritative; extraction is not diagram interpretation.

| PDF pages | Content |
|---|---|
| 1–11 | Official Library Header Specification: headers, classifications, aliases, licences, BFC, history |
| 19–30 | Official Model Repository specification and rules (MPD examples pp.22–24) |
| 31–47 | Colour Definition Reference (snapshot; query the installed `LDConfig.ldr`) |
| 48–51 | Common Error Check Messages |
| 61–83 | File Format 1.0.2: encoding p.61; whitespace/CRLF/axes p.62; units and types p.63; transforms pp.64–65; lines/polygons pp.65–67; conditional edges pp.67–68; colours pp.68–70; META pp.70–73 |
| 84–90 | `!COLOUR` extension |
| 91–108 | BFC extension (commands pp.94–96; determinant vs `INVERTNEXT` pp.97–98) |
| 109–116 | `!TEXMAP` extension (needs external review here) |
| 117–124 | `!CATEGORY` and `!KEYWORDS` |
| 125–129 | MPD and `!DATA` (blocks p.125; main block and namespace p.126) |
| 140–157 | Official Parts Library Specifications 2.4: naming p.140; matrix and numeric rules p.141; angle tolerances p.142; origins p.143 |
| 158–171 | Part Number Specification: design vs element IDs p.159; subparts, shortcuts, patterns, stickers pp.159–165 |

The specification describes a geometry language: it supplies no connection database, collision solver, part/colour availability or structural model. Nova's upright rectangular profiles are curated aids, not specification statements.

## Source docs

Verbatim copies, for details not covered above:

- [docs/agent/reference/ldraw.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/ldraw-format/references/docs-agent-reference-ldraw.md)
