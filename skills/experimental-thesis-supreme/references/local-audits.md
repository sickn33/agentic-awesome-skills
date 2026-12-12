# Local checks

Choose the prose profile by passage. Use --profile quantitative for statistical claims, qualitative for interviews, technical for documentation and general for ordinary prose. CLI defaults follow the skill (experimental quantitative, compilative qualitative, standalone general). The Python analyse API retains its quantitative default for compatibility. A score never decides acceptance. Compare the same section before and after revision with `python3 scripts/prose_audit.py --compare before.md after.md --json`. Review changes to tokens and IT/EN cues, including negation, units, scope, direction, modality, causal language and attribution. A cue change can reflect harmless rephrasing. Unchanged cues can hide swapped subjects, altered relations and unsupported inferences. Always read both versions.

## Keyed drafts only

Run the following from the skill folder using actual project paths.

    python3 scripts/citation_audit.py draft.md references.bib sources/evidence.json

Use a manuscript-only copy with Pandoc [@key] or LaTeX \cite{key} and a project-specific BibTeX file (one entry header per line). For Word or author–year prose, map citations manually to keys in a separate review copy. Check every mapping against the original. Never insert invented identifiers or edit approved prose for tooling. Mixed formats, comments, macros and complex markup need manual review.

Keep the following JSON array beside local UTF-8 source texts. Add one record for each excerpt to check, including multiple records per key when needed.

    [{"key":"example","file":"texts/example.txt","page":2,"excerpt":"exact contiguous source passage"}]

Use pdftotext with default page breaks. Page is the 1-based PDF sheet separated by form feeds. Record printed locators separately. For unpaginated files use page 1. Check scans and extraction errors against the original page. No external upload.

Exit 1 reports findings, 2 an input error, 0 no detected discrepancies. Review duplicate, missing and unused entries and unmatched excerpts. Independently check source identity, metadata, quotation fidelity, coverage of every claim and whether each passage supports its interpretation. A match proves only normalized text presence at a supplied location. Keep review files out of the manuscript.

## DOI checks and interpretation

Use scripts/doi_audit.py references.json cache-dir to replay local metadata. Only add --online if contacting Crossref or DataCite with the public DOI identifiers is authorized. It refreshes cached responses and sends no manuscript, titles or excerpts. Respect confidential project restrictions and stop on registry errors. A network failure, unsupported identifier or inconsistent author record is an open check. No access to full text is inferred from a match.

    [{"key":"example","registry":"crossref","doi":"10.1093/ije/dyu029","year":2014,"first_author":"Muller","title":"Estimating predicted probabilities from logistic regression: different methods correspond to different target populations"}]

Use "datacite" for DataCite records. Check all authors, publication versions, corrections and identifiers manually. The script compares DOI, normalized title, first family name and year (online or print). It does not resolve author aliases.

For relevance checks add an exact "claim" string from the review copy to each evidence record. The local citation audit flags suspicious support, numbers, polarity, direction, modality, causal force and low word overlap. Verify the source page first. A translation, year in a citation or a derived calculation can cause an alert. Inspect the complete passage and qualify each claim as supported, partial, contradicted or unresolved with a locator and rationale. Cross-check the key next to that exact sentence. Check every claim even when no alerts appear.

In the keyed review copy give each ledger claim a unique passage immediately followed by its Pandoc or LaTeX citation group in the same paragraph. Place multiple keys in one group. An occurrence elsewhere in the draft does not validate attribution. Duplicate passages and unsupported syntax require a manual check against the original. The matched list measures excerpt presence only. Read the issues array even if every key matched.

For indirect quotations set the evidence row's key and page to the source actually read. Set secondary to the original author's name and include it in claim with an explicit marker such as “as cited in” or “citato da”. Check other languages and citation styles manually. A marker cannot establish that the account is accurate. Never attribute a page of the consulted source to the unread original.


## Optional model check

Finish the independent reading in references/meaning-review.md before looking at scores. Use one command from this skill’s directory. Without verified local weights or packages, do the check by hand. No network or model is needed for routine work or the bundled tests.

    python3 scripts/semantic_review.py MODE pairs.json MODEL_DIRECTORY

Supply a nonempty array of objects. Evidence uses excerpt and claim. Rewrites use before and after. Keep restricted files local. Choose a single mode appropriate to the inputs.

| Mode | Purpose | Local files and runtime |
|---|---|---|
| evidence, rewrite | Bilingual MiniLM, one direction for evidence and both for revision | [Model](https://huggingface.co/onnx-community/multilingual-MiniLMv2-L6-mnli-xnli-ONNX/tree/ca5daf3d11b6c4b3143b1f4602a2edfb64c3ad7e) tokenizer.json and model_quantized.onnx together, ONNX Runtime |
| it-evidence | Italian entailment, review below 0.98 | [mDeBERTa](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-mnli-xnli) config.json, tokenizer.json and model_quantized.onnx in it/, ONNX Runtime |
| en-rewrite | English paraphrase, review below 0.71 | [PAWS specialist](https://huggingface.co/Shadow895/deberta-v3-base-paws) config.json, tokenizer.json and model.safetensors in en/, PyTorch, Transformers and safetensors |

Tested with Python 3.12, NumPy, tokenizers, ONNX Runtime 1.32.0 or PyTorch 2.10.0 and Transformers 4.57.6. SHA-256 checks reject mismatched assets. The tool downloads nothing. Pairs beyond 512 tokens require manual review without truncation. Exit 1 flags review, 2 signals input or setup failure. Scores do not measure truth or authorship. Read flagged and unflagged pairs in context.

## Portable tests

Run python3 -B scripts/test_local.py from the skill folder. These checks use only the standard library, synthetic inputs and temporary files.
