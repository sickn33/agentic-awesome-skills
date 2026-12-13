#!/usr/bin/env python3
"""Bilingual (Italian + English) academic prose and anti-slop audit tool.

Zero-dependency (Python 3.9+ standard library). Reads Markdown (.md), LaTeX (.tex),
plain text (.txt), and Word (.docx) files, masking code blocks, math, LaTeX commands,
tables, URLs, and direct quotations so only editable narrative prose is scanned.

Modes:
  1. Default audit       : P0/P1/P2 findings + rhythm heuristics (auto-detects IT/EN)
  2. --claims            : Content pre-pass flagging 40+ word paragraphs with no visible
                           evidence anchor (number, citation, figure/table ref, acronym,
                           or named method)
  3. --first-sentences   : Extract opening sentence of every paragraph in sequence to
                           check argument skeleton and cohesion
  4. --compare OLD NEW   : Preservation check comparing numbers, citations, figure/table
                           references, and placeholders across a rewrite

Editorial disclaimer: every flag is a heuristic candidate for human/agent judgment,
never an authorship verdict or a licence for blind find-and-replace.

Usage:
    python3 scripts/prose_audit.py draft/ch5_discussion.md
    python3 scripts/prose_audit.py draft/ch5_discussion.md --lang it --json
    python3 scripts/prose_audit.py draft/ch5_discussion.md --claims
    python3 scripts/prose_audit.py draft/ch5_discussion.md --first-sentences
    python3 scripts/prose_audit.py --compare draft/ch5_old.md draft/ch5_new.md
    cat section.txt | python3 scripts/prose_audit.py - --lang auto
"""

from __future__ import annotations

import argparse
from pathlib import Path
from collections import Counter
from dataclasses import asdict, dataclass
import json
import re
import statistics
import sys
import xml.etree.ElementTree as ET
import zipfile

for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors="replace")


@dataclass
class Finding:
    line: int
    severity: str
    category: str
    weight: float
    match: str
    hint: str


# ---------------------------------------------------------------------------
# Pattern catalogs: (regex, severity, weight, category, hint)
# ---------------------------------------------------------------------------

COMMON_PATTERNS: list[tuple[str, str, float, str, str]] = [
    (
        r"\[(?:TO VERIFY|DA VERIFICARE|TBD|TODO|INSERT)[^\]]*\]|\b(?:TODO|TBD|FIXME)\b",
        "P0",
        5.0,
        "placeholder",
        "Unresolved placeholder: verify and replace before delivery.",
    ),
]

EN_PATTERNS: list[tuple[str, str, float, str, str]] = [
    # P0 — Credibility killers
    (
        r"\b(as an ai(?: language model)?|i hope this helps|certainly!|great question!|"
        r"let me know if you|here(?:'s| is) (?:a|an|the) (?:revised|improved|rewritten) (?:version|draft))\b",
        "P0",
        10.0,
        "chat-residue",
        "Delete assistant boilerplate left in manuscript prose.",
    ),
    (
        r"\b(i apologi[sz]e|as of my (?:last )?knowledge (?:cutoff|update)|"
        r"based on the information available to me)\b",
        "P0",
        10.0,
        "cutoff-disclaimer",
        "Delete model knowledge-cutoff disclaimer.",
    ),
    (
        r"\b(?:experts|scholars|researchers|observers|critics) (?:widely )?(?:argue|believe|agree|suggest|note) that\b",
        "P0",
        3.0,
        "vague-attribution",
        "Name and cite the specific verified study instead of a vague collective attribution.",
    ),
    # P1 — Obvious AI vocabulary, hype, framing, hedge stacks
    (
        r"\bdelv(?:e|es|ed|ing)\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "Name the concrete method or action ('examine', 'estimate', 'compare').",
    ),
    (
        r"\b(?:rich |intricate |complex )?tapestry\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "Name the actual components or relationships instead of 'tapestry'.",
    ),
    (
        r"\b(?:ever-evolving|rapidly evolving|ever-changing|fast-paced) (?:landscape|field|world|environment)\b",
        "P1",
        3.0,
        "filler-frame",
        "Cut generic scene-setting or state the specific documented change and timeframe.",
    ),
    (
        r"\bin (?:today's|the modern|the current) (?:world|era|landscape|age)\b",
        "P1",
        3.0,
        "filler-frame",
        "Delete stock opening; open directly with the research problem or construct.",
    ),
    (
        r"\b(?:the )?realm of\b",
        "P1",
        2.0,
        "stock-vocabulary",
        "Name the field directly instead of 'the realm of'.",
    ),
    (
        r"\bnavigat(?:e|es|ing) the (?:complexities|landscape|challenges|intricacies)\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "State the specific difficulty and how it is handled.",
    ),
    (
        r"\b(?:is|serves as|stands as) a testament to\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "State what the evidence shows directly.",
    ),
    (
        r"\bunderscor(?:e|es|ed|ing) the (?:importance|need|significance|critical)\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "Show the consequence or magnitude instead of announcing importance.",
    ),
    (
        r"\bplays? an? (?:pivotal|crucial|vital|key|critical|important) role\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "Name the mechanism or quantitative share ('accounts for X%', 'mediates Y').",
    ),
    (
        r"\bpav(?:e|es|ed|ing) the way (?:for|to)\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "State concretely what follow-up test or application becomes possible.",
    ),
    (
        r"\bshed(?:s|ding)? (?:new )?light on\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "State what was learned ('shows', 'clarifies why').",
    ),
    (
        r"\b(?:multifaceted|paramount|seamless(?:ly)?|meticulous(?:ly)?|intricacies|holistic)\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "Replace decorative adjective with a specific, evidenced property or cut.",
    ),
    (
        r"\b(?:leverag(?:e|es|ed|ing)|harness(?:es|ed|ing)?|unlock(?:s|ed|ing)?|empower(?:s|ed|ing)?)\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "Prefer plain academic verbs ('use', 'apply', 'enable') unless technical.",
    ),
    (
        r"\b(?:showcas(?:e|es|ed|ing)|boast(?:s|ed|ing)?|garner(?:s|ed|ing)?)\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "Replace promotional verb with 'show', 'have', or 'receive'.",
    ),
    (
        r"\b(?:a )?(?:myriad|plethora) of\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "Give the exact count or say 'many'.",
    ),
    (
        r"\b(?:game[- ]chang(?:er|ing)|groundbreaking|revolutioni[sz](?:e|es|ed|ing)|"
        r"paradigm[- ]shift(?:ing)?|cutting[- ]edge|unprecedented)\b",
        "P1",
        3.0,
        "promotional-hype",
        "Remove self-praise; let the design and effect size carry the claim.",
    ),
    (
        r"\b(?:remarkabl[ey]|incredibl[ey]|truly|undeniabl[ey]|profound(?:ly)?)\b",
        "P1",
        1.5,
        "empty-emphasis",
        "Cut empty intensifier or quantify from verified output.",
    ),
    (
        r"\bit is (?:important|worth|crucial|essential|interesting) to (?:note|mention|highlight|emphasi[sz]e) that\b",
        "P1",
        3.0,
        "filler-frame",
        "Delete the frame and state the point directly.",
    ),
    (
        r"\b(?:it should be noted|it is worth noting|needless to say|it goes without saying)\b",
        "P1",
        3.0,
        "filler-frame",
        "Delete the frame and state the point directly.",
    ),
    (
        r"\b(?:due to the fact that|in light of the fact that|owing to the fact that)\b",
        "P1",
        1.5,
        "wordiness",
        "Use 'because'.",
    ),
    (
        r"\b(?:a wide (?:range|variety|array) of|a diverse (?:range|array) of)\b",
        "P1",
        1.5,
        "vagueness",
        "Name the actual categories or give the count.",
    ),
    (
        r"\b(?:may|might|could) (?:potentially|possibly|perhaps|conceivably)\b",
        "P1",
        3.0,
        "hedge-stack",
        "Remove the redundant second hedge; keep one calibrated to the evidence.",
    ),
    (
        r"\b(?:potentially|possibly) (?:suggest|indicate|imply)s?\b",
        "P1",
        2.0,
        "hedge-stack",
        "Keep a single hedge matching the strength of the design.",
    ),
    (
        r"\b(?:perform|conduct) an analysis of\b",
        "P1",
        1.0,
        "nominalization",
        "Use the full verb: 'analyze'.",
    ),
    # P2 — Bipolar candidates (check semantic implication before cutting!) & signposting
    (
        r"\bnot (?:only|just|merely) [^.;:!?]{1,80}?,? but (?:also )?",
        "P2",
        0.5,
        "bipolar-candidate",
        "[Candidate] Check meaning: state both points plainly if ornamental; preserve if genuine contrast or dual claim.",
    ),
    (
        r"\b(?:isn't|is not|wasn't|was not) (?:just|merely|simply) (?:about )?[^.;!?]{1,65}?[,;—:-]+ (?:it's|it is|but)\b",
        "P2",
        0.5,
        "bipolar-candidate",
        "[Candidate] Semantic implication test: cut negative half only if Y already entails not-X.",
    ),
    (
        r"^\s*(?:in conclusion|in summary|to sum up|overall|ultimately),",
        "P2",
        1.0,
        "signposting",
        "Check if section heading already signals closure; cut redundant wrap-up label.",
    ),
]

IT_PATTERNS: list[tuple[str, str, float, str, str]] = [
    # P0 — Credibility killers
    (
        r"\b(?:certamente!|ottima domanda!|spero(?: che questo)? ti sia utile|"
        r"fammi sapere se|ecco (?:a te )?(?:la |una )?(?:versione|bozza) (?:riveduta|rivista|migliorata)|"
        r"come modello linguistico|in quanto intelligenza artificiale)\b",
        "P0",
        10.0,
        "chat-residue",
        "Elimina il residuo conversazionale da assistente.",
    ),
    (
        r"\b(?:alla data del mio ultimo aggiornamento|fino al mio ultimo aggiornamento|"
        r"secondo il mio ultimo aggiornamento|al mio cutoff di conoscenza)\b",
        "P0",
        10.0,
        "cutoff-disclaimer",
        "Elimina il disclaimer da cutoff del modello.",
    ),
    (
        r"\b(?:molti|numerosi|diversi) (?:studiosi|esperti|autori|ricercatori) (?:ritengono|affermano|sostengono|concordano)\b|"
        r"\b(?:secondo|a detta di) (?:molti |numerosi )?(?:esperti|studiosi|osservatori del settore|fonti autorevoli)\b",
        "P0",
        3.0,
        "vague-attribution",
        "Attribuzione vaga: nomina e cita gli studi verificati o segnala il vuoto nelle note.",
    ),
    # P1 — Generic openings, frames, periphrases, antilingua, calques, academic-essay tics
    (
        r"\b(?:nel contesto odierno|nell'era digitale|nel panorama attuale|in un mondo sempre più|"
        r"in questo preciso momento storico|nel mondo contemporaneo)\b",
        "P1",
        3.0,
        "filler-frame",
        "Taglia la cornice generica e apri direttamente sulla domanda, sul costrutto o sul risultato.",
    ),
    (
        r"\b(?:è importante|vale la pena|occorre|è fondamentale|è essenziale|è interessante) "
        r"(?:sottolineare|notare|evidenziare|ricordare|osservare|menzionare|considerare) (?:che|come)\b",
        "P1",
        3.0,
        "filler-frame",
        "Togli la cornice e afferma il punto direttamente.",
    ),
    (
        r"\b(?:va detto che|detto questo,|in quest'ottica,|alla luce di quanto sopra|"
        r"senza ulteriori indugi|approfondiamo|andiamo a vedere|vediamo insieme)\b",
        "P1",
        2.0,
        "filler-frame",
        "Rimuovi segnaletica o formula di servizio se non aggiunge una relazione logica reale.",
    ),
    (
        r"\b(?:si configura come|si pone come|si presenta come|si erge a|assurge a|risulta essere)\b",
        "P1",
        2.5,
        "copula-periphrasis",
        "Preferisci 'è/sono/ha' a parità di significato.",
    ),
    (
        r"\b(?:gioca|svolge) un ruolo (?:cruciale|fondamentale|chiave|centrale|vitale|determinante|imprescindibile)\b",
        "P1",
        3.0,
        "stock-vocabulary",
        "Sostituisci con il meccanismo o la grandezza effettiva ('spiega il X% di Y', 'media l'effetto').",
    ),
    (
        r"\b(?:getta nuova luce su|apre (?:nuovi orizzonti|la strada a)|lascia un'impronta indelebile|"
        r"pietra miliare|snodo cruciale|punto di svolta|patrimonio inestimabile|senza precedenti|"
        r"rivoluzionari[oaei]|epocal[ei])\b",
        "P1",
        2.5,
        "promotional-hype",
        "Abbassa di un'ottava: sostituisci enfasi/hype con ciò che i dati o il disegno effettivamente mostrano.",
    ),
    (
        r"\b(?:sfaccettat[oaei]|intricat[oaei]|imprescindibil[ei]|inestimabil[ei]|"
        r"sinergi[ae]|delicato equilibrio|sapiente miscela)\b",
        "P1",
        1.5,
        "stock-vocabulary",
        "Lessico AI ad alta frequenza: sostituisci con una proprietà specifica o dirada.",
    ),
    (
        r"\b(?:al fine di|allo scopo di|in ragione del fatto che|in virtù del fatto che|"
        r"in ottemperanza a|porre in essere|provvedere a|addivenire a|in seno a)\b",
        "P1",
        2.0,
        "antilingua",
        "Burocratese/antilingua: usa forme dirette ('per', 'perché', 'fare', 'in').",
    ),
    (
        r"\b(?:effettuare (?:un(?:'|a )?(?:analisi|controllo|verifica|valutazione|studio))|"
        r"procedere alla (?:verifica|valutazione|raccolta|analisi)|"
        r"sottoporre a esame|portare a compimento|dare comunicazione)\b",
        "P1",
        2.0,
        "antilingua",
        "Verbo vuoto + astratto: usa il verbo pieno ('analizzare', 'verificare', 'valutare', 'esaminare', 'concludere').",
    ),
    (
        r"\b(?:problematic(?:a|he)|tematic(?:a|he)|tipologi(?:a|e)|attenzionare|efficientare|"
        r"criticità|tempistic(?:a|he)|progettualità|implementare)\b",
        "P1",
        1.0,
        "antilingua",
        "Controlla se una parola comune o un verbo pieno funziona meglio ('problema', 'tema', 'tipo', 'tempi', 'applicare').",
    ),
    (
        r"\b(?:fa(?:re|nno)?|ha fatto) senso\b",
        "P1",
        3.0,
        "semantic-calque",
        "Calco dall'inglese ('make sense'): usa 'ha senso' / 'avere senso' (in italiano 'fare senso' = fare ribrezzo).",
    ),
    (
        r"\b(?:in questo senso preciso|nel senso (?:stretto|forte|debole|proprio) del termine|dichiaratamente)\b",
        "P1",
        2.0,
        "pseudo-precision",
        "Glossa metalinguistica vuota: togli o esplicita la definizione effettiva dalla fonte.",
    ),
    (
        r"\b(?:posta concettuale|cifra retorica|asse identitario|matrice argomentativa)\b",
        "P1",
        2.0,
        "academic-umbrella",
        "Nome-ombrello astratto: nomina direttamente il concetto o il referente concreto.",
    ),
    (
        r"\b(?:il presente paragrafo|la presente sezione|il presente capitolo|il presente lavoro)\b",
        "P1",
        1.5,
        "metatextual-self-ref",
        "Autoriferimento formale: spesso eliminabile o sostituibile con 'questa sezione' / voce diretta.",
    ),
    (
        r"\b(?:resta(?: comunque)? vero che|vale comunque che|tutto questo si riassume in:?|"
        r"il filo che le tiene è uno solo:?|la somiglianza è precisa|la distinzione è netta|"
        r"il parallelo è puntuale)\b",
        "P1",
        2.0,
        "academic-essay-tic",
        "Tic saggistico AI (chiusura falsa, meta-annuncio o autovalutazione): lascia parlare l'argomento direttamente.",
    ),
    (
        r"\b(?:non a caso|non è un caso che|guarda caso)\b",
        "P1",
        1.5,
        "pseudo-significance",
        "Conserva solo se la frase seguente dimostra il nesso; altrimenti elimina la formula.",
    ),
    (
        r"\bci (?:invita a|ricorda che|interroga|costringe a riflettere|pone una domanda)\b",
        "P1",
        2.0,
        "cosmic-we",
        "Noi/ci cosmico: assegna un soggetto reale ('lo studio mostra', 'il risultato indica').",
    ),
    (
        r"\b(?:potrebbe|potrebbero|può|possono) (?:potenzialmente|forse|eventualmente)\b|"
        r"\b(?:potenzialmente|eventualmente) (?:suggerire|indicare|implicare)\b",
        "P1",
        3.0,
        "hedge-stack",
        "Cumulo di cautele: conserva un solo marcatore di incertezza calibrato sull'evidenza.",
    ),
    (
        r"\b(?:estremamente|assolutamente|incredibilmente|straordinariamente|indubbiamente|fondamentalmente|sostanzialmente)\b",
        "P1",
        1.0,
        "intensifier-adverb",
        "Verifica se l'avverbio in -mente aggiunge precisione; se la frase regge senza, toglilo.",
    ),
    (
        r"\b(?:nonostante alcune sfide|nonostante le difficoltà).{0,50}(?:futuro|prospettiv|orizzont)",
        "P1",
        2.5,
        "optimistic-closer",
        "Chiusura generica ottimistica: sostituisci con limiti concreti o ipotesi di ricerca specifica.",
    ),
    (
        r"\b(?:qual'è|un pò)\b",
        "P1",
        3.0,
        "italian-puritas",
        "Errore ortografico: scrivi 'qual è' (senza apostrofo) o 'un po'' (con apostrofo, non accento).",
    ),
    # P2 — All 4 passes of Italian bipolar negative parallelism (CANDIDATES ONLY: 0 weight individually; penalized only if clustered)
    (
        r"\bnon è [^.;:!?]{1,65}, ma\b",
        "P2",
        0.0,
        "bipolar-candidate",
        "[Candidato giro 1] Test di implicazione: taglia il polo negativo solo se Y implica già 'non X' nel contesto.",
    ),
    (
        r", (?:e )?non [^.;:!?]{3,45}[.;:]",
        "P2",
        0.0,
        "bipolar-candidate",
        "[Candidato giro 2 - inversione] Verifica se l'esclusione porta informazione; in caso di dubbio, preserva.",
    ),
    (
        r"\bnon è [^.;:!?]{1,65}: è\b",
        "P2",
        0.0,
        "bipolar-candidate",
        "[Candidato giro 3 - due punti] Variante frequente in saggistica: applica il test di implicazione prima di tagliare.",
    ),
    (
        r"\bnon (?:sono|viene|vengono|ha|hanno|era|erano|sarà|saranno|si tratta(?: tanto)? di) [^.;:!?]{1,65},? (?:ma|quanto)\b",
        "P2",
        0.0,
        "bipolar-candidate",
        "[Candidato giro 4 - tempi/plurali] Applica il test di implicazione; preserva contrasti teorici e citazioni.",
    ),
    (
        r"\bnon solo [^.;:!?]{1,75},? ma anche\b",
        "P2",
        0.0,
        "bipolar-candidate",
        "[Candidato] Se somma due elementi reali conserva entrambi; togli solo la cornice ripetitiva.",
    ),
    (
        r"\b(?:attraverso l'uso di|attraverso un processo di|in termini di)\b",
        "P2",
        1.0,
        "calque-wordiness",
        "Valuta una resa più asciutta ('con', 'usando', verbo pieno) se ricorre spesso.",
    ),
]

EN_TRANSITION_START = re.compile(
    r"^(?:moreover|furthermore|additionally|in addition|consequently|thus|hence|therefore|"
    r"notably|importantly|interestingly|crucially|ultimately|overall|indeed)\b",
    re.I,
)
IT_TRANSITION_START = re.compile(
    r"^(?:inoltre|altresì|peraltro|tuttavia|pertanto|dunque|quindi|di conseguenza|"
    r"cionondimeno|nondimeno|ciò nonostante|per di più|oltretutto|infatti|in conclusione|"
    r"in sintesi|in definitiva|nello specifico)\b",
    re.I,
)

STATS_CONTEXT = re.compile(
    r"(p\s*[<=>≤≥]|(?-i:\b(?:CI|IC)\b)\s*(?:=|:|\[|\(|[0-9])|95\s*%\s*(?-i:(?:CI|IC))\b|"
    r"confidence interval|intervallo di confidenza|\bt\(|\bf\(|"
    r"χ2|chi[- ]?quadr|chi[- ]?square|\bz\s*=|\br\s*=|effect size|dimensione dell'effetto|"
    r"cohen|odds ratio|hazard ratio|relative risk|"
    r"(?-i:\b(?:OR|HR|RR|aOR|aHR)\b)\s*(?:=|:|\(|[0-9])|"
    r"\b(?:beta|β|η²|eta)\s*=|"
    r"95\s*%|statistic|anova|regression|t-test|mann-whitney|wilcoxon|kruskal|test\b|\b(?:α|alpha)\s*=)",
    re.I,
)

ITALIAN_STOPWORDS = {
    "che", "della", "delle", "degli", "dello", "nella", "nelle", "negli", "nello",
    "con", "per", "sono", "come", "questo", "questa", "questi", "queste", "anche",
    "non", "tra", "fra", "più", "stato", "stata", "stati", "state", "essere", "studio",
    "risultati", "campione", "ipotesi", "metodo", "analisi",
}
ENGLISH_STOPWORDS = {
    "the", "and", "that", "with", "for", "from", "this", "these", "those", "were",
    "was", "have", "has", "which", "their", "between", "study", "results", "sample",
    "hypotheses", "method", "analysis", "participants",
}


# ---------------------------------------------------------------------------
# Input reading and prose masking
# ---------------------------------------------------------------------------


_W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def _extract_docx_xml_text(xml_bytes: bytes, include_tables: bool) -> str:
    """Extract paragraph text from a WordprocessingML part using ElementTree, dropping w:del."""
    root = ET.fromstring(xml_bytes)
    if not root.tag.startswith(_W_NS):
        raise ValueError("unsupported WordprocessingML namespace")

    def _walk(elem: ET.Element, out: list[str]) -> None:
        tag = elem.tag
        if tag == f"{_W_NS}del":
            return
        if tag == f"{_W_NS}tbl":
            if not include_tables:
                out.append("\n\n")
                return
            for tr in elem.findall(f".//{_W_NS}tr"):
                cells: list[str] = []
                for tc in tr.findall(f"./{_W_NS}tc"):
                    cell_parts: list[str] = []
                    for p in tc.findall(f".//{_W_NS}p"):
                        p_buf: list[str] = []
                        _walk_runs(p, p_buf)
                        txt = "".join(p_buf).strip()
                        if txt:
                            cell_parts.append(txt)
                    cells.append(" ".join(cell_parts))
                if any(cells):
                    out.append(" | ".join(cells) + "\n")
            out.append("\n")
            return
        if tag == f"{_W_NS}p":
            p_buf: list[str] = []
            _walk_runs(elem, p_buf)
            line = "".join(p_buf).strip()
            if line:
                out.append(line + "\n\n")
            return
        for child in elem:
            _walk(child, out)

    def _walk_runs(elem: ET.Element, buf: list[str]) -> None:
        tag = elem.tag
        if tag == f"{_W_NS}del":
            return
        if tag == f"{_W_NS}t" and elem.text:
            buf.append(elem.text)
            return
        if tag == f"{_W_NS}tab":
            buf.append(" ")
            return
        if tag in (f"{_W_NS}br", f"{_W_NS}cr"):
            buf.append("\n")
            return
        for child in elem:
            _walk_runs(child, buf)

    chunks: list[str] = []
    _walk(root, chunks)
    return "".join(chunks)


def read_input_with_coverage(path: str, include_tables: bool = False) -> tuple[str, dict[str, str]]:
    if path == "-":
        return sys.stdin.read(), {
            "body": "checked",
            "tables": "checked" if include_tables else "excluded-for-prose",
            "footnotes": "n/a",
            "endnotes": "n/a",
        }
    if path.lower().endswith(".docx"):
        with zipfile.ZipFile(path) as zf:
            names = set(zf.namelist())
            parts: list[str] = []
            parts.append(_extract_docx_xml_text(zf.read("word/document.xml"), include_tables=include_tables))
            cov: dict[str, str] = {
                "body": "checked",
                "tables": "checked" if include_tables else "excluded-for-prose",
                "footnotes": "absent",
                "endnotes": "absent",
                "other_docx_parts": "not-checked",
            }
            if "word/footnotes.xml" in names:
                fn_text = _extract_docx_xml_text(zf.read("word/footnotes.xml"), include_tables=include_tables).strip()
                if fn_text:
                    parts.append("\n" + fn_text)
                cov["footnotes"] = "checked"
            if "word/endnotes.xml" in names:
                en_text = _extract_docx_xml_text(zf.read("word/endnotes.xml"), include_tables=include_tables).strip()
                if en_text:
                    parts.append("\n" + en_text)
                cov["endnotes"] = "checked"
        return "\n".join(parts), cov
    with open(path, encoding="utf-8") as fh:
        return fh.read(), {
            "body": "checked",
            "tables": "checked" if include_tables else "excluded-for-prose",
            "footnotes": "n/a",
            "endnotes": "n/a",
        }


def read_input(path: str, include_tables: bool = False) -> str:
    text, _ = read_input_with_coverage(path, include_tables=include_tables)
    return text


def _replace_keeping_newlines(match: re.Match[str]) -> str:
    return re.sub(r"[^\n]", " ", match.group(0))


def mask_direct_quotes_multiline(text: str) -> str:
    """Replace single-line and multi-line direct quotations (no arbitrary length cap), preserving line numbers."""
    text = re.sub(r"«[^»]{2,}»", _replace_keeping_newlines, text, flags=re.S)
    text = re.sub(r"“[^”]{2,}”", _replace_keeping_newlines, text, flags=re.S)
    # Double-quoted spans within the same paragraph (no blank line break)
    text = re.sub(r'"(?:[^"\n]|\n(?!\s*\n)){2,}"', _replace_keeping_newlines, text)
    return text


def mask_display_math_multiline(text: str) -> str:
    """Mask multi-line $$...$$ and \\[...\\] display math blocks while preserving line numbers."""
    text = re.sub(r"\$\$.*?\$\$", _replace_keeping_newlines, text, flags=re.S)
    text = re.sub(r"\\\[.*?\\\]", _replace_keeping_newlines, text, flags=re.S)
    return text


def mask_direct_quotes(line: str) -> str:
    """Replace quoted spans on a single line with spaces so direct quotations stay protected."""
    return mask_direct_quotes_multiline(line)


def is_latex_text(text: str, path: str = "") -> bool:
    if path.lower().endswith(".tex"):
        return True
    return bool(re.search(r"\\(?:documentclass|begin\{document\}|section\*?\{|cite[tp]?\{)", text))


def extract_prose_lines(
    text: str, mask_quotes: bool = True, is_latex: bool = False
) -> list[tuple[int, str]]:
    """Return (line_no, cleaned_prose) pairs excluding code, math, tables, URLs, and markup."""
    out: list[tuple[int, str]] = []
    in_fence = False
    in_html_comment = False
    skip_env = 0
    envs = (
        r"(?:equation|align|gather|multline|eqnarray|verbatim|lstlisting|minted|"
        r"tikzpicture|tabular|table|figure)\*?"
    )
    source_text = mask_display_math_multiline(text)
    if mask_quotes:
        source_text = mask_direct_quotes_multiline(source_text)
    for n, raw in enumerate(source_text.splitlines(), 1):
        line = raw
        stripped = line.strip()
        if stripped.startswith(("```", "~~~")):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        # Strip HTML comments (single-line and multi-line) in Markdown/text
        if in_html_comment:
            if "-->" in line:
                line = line.split("-->", 1)[1]
                in_html_comment = False
            else:
                continue
        while "<!--" in line:
            before, after = line.split("<!--", 1)
            if "-->" in after:
                line = before + " " + after.split("-->", 1)[1]
            else:
                line = before
                in_html_comment = True
                break
        stripped = line.strip()
        if not stripped:
            continue
        if is_latex and re.search(rf"\\begin\{{{envs}\}}", line):
            skip_env += 1
        if skip_env:
            if re.search(rf"\\end\{{{envs}\}}", line):
                skip_env -= 1
            continue
        # Skip Markdown table rows, blockquotes (protected quotations), and horizontal rules
        if stripped.startswith("|") or (mask_quotes and stripped.startswith(">")) or re.match(r"^[-*_]{3,}$", stripped):
            continue
        if is_latex:
            line = re.sub(r"(?<!\\)%.*", "", line)
        line = re.sub(r"\$\$.*?\$\$|\$[^$]*\$|\\\(.*?\\\)|\\\[.*?\\\]", " ", line)
        line = re.sub(
            r"\\(?:cite[tp]?|ref|eqref|label|autoref|cref|url|href)\*?(?:\[[^\]]*\])*\{[^}]*\}",
            " ",
            line,
        )
        line = re.sub(
            r"\\(?:textbf|textit|emph|underline|section|subsection|subsubsection|paragraph|caption)\*?\{([^}]*)\}",
            r"\1",
            line,
        )
        line = re.sub(r"\\[a-zA-Z]+\*?(?:\[[^\]]*\])?", " ", line)
        line = re.sub(r"`[^`]*`", " ", line)
        line = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", line)
        line = re.sub(r"https?://\S+", " ", line)
        line = re.sub(r"^\s{0,3}#{1,6}\s*", "", line)
        line = re.sub(r"[{}]", "", line)
        if line.strip():
            out.append((n, line))
    return out


def split_paragraphs_raw(text: str) -> list[tuple[int, str]]:
    chunks: list[tuple[int, str]] = []
    para: list[str] = []
    start = 1
    in_fence = False
    for line_no, raw in enumerate(text.splitlines(), 1):
        stripped = raw.strip()
        if stripped.startswith(("```", "~~~")):
            in_fence = not in_fence
            if para:
                chunks.append((start, "\n".join(para)))
                para = []
            continue
        if in_fence:
            continue
        if stripped:
            if not para:
                start = line_no
            para.append(raw)
        elif para:
            chunks.append((start, "\n".join(para)))
            para = []
    if para:
        chunks.append((start, "\n".join(para)))
    return chunks


def split_sentences(text: str) -> list[str]:
    protected = re.sub(
        r"\b(e\.g|i\.e|et al|cf|cfr|vs|Fig|Figs|Figg|Eq|Eqs|Tab|Tabb|Sez|Cap|pp|p|vol|n|"
        r"approx|resp|ca|Dr|Dott|Prof|Mr|Ms|No)\.",
        r"\1<DOT>",
        text,
    )
    parts = re.split(r"(?<=[.!?])\s+(?=[A-ZÀÈÉÌÒÙ0-9\"'(«“])", protected)
    return [p.replace("<DOT>", ".").strip() for p in parts if len(p.split()) >= 3]


def detect_language(prose: str) -> str:
    tokens = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ']+", prose.lower())
    it_hits = sum(t in ITALIAN_STOPWORDS for t in tokens)
    en_hits = sum(t in ENGLISH_STOPWORDS for t in tokens)
    # Count accented vowels as an additional Italian cue
    accent_hits = len(re.findall(r"[àèéìòù]", prose.lower()))
    if it_hits + accent_hits * 0.5 >= en_hits:
        return "it" if (it_hits > 0 or accent_hits > 0) else "en"
    return "en"


# ---------------------------------------------------------------------------
# Mode 1: Main bilingual audit
# ---------------------------------------------------------------------------


def analyse(text: str, lang_opt: str = "auto", path: str = "", profile: str = "quantitative") -> dict:
    latex = is_latex_text(text, path)
    raw_lines = text.splitlines()
    lines = extract_prose_lines(text, mask_quotes=True, is_latex=latex)
    prose = "\n".join(t for _, t in lines)
    lang = detect_language(prose) if lang_opt == "auto" else lang_opt

    words = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]*", prose)
    n_words = max(len(words), 1)
    findings: list[Finding] = []

    active_patterns = list(COMMON_PATTERNS) + (IT_PATTERNS if lang == "it" else EN_PATTERNS)
    compiled = [(re.compile(p, re.I | re.M), sev, w, cat, h) for p, sev, w, cat, h in active_patterns]

    for n, t in lines:
        for rx, sev, w, cat, hint in compiled:
            for m in rx.finditer(t):
                findings.append(Finding(n, sev, cat, w, m.group(0).strip(), hint))

        # Check unsupported statistical "significant(ly)" / "significativ*"
        # Use unmasked raw line + immediate neighbors so inline math ($p = 0.01$) is visible.
        sig_rx = (
            r"\bsignificativ(?:o|a|i|e|amente)\b"
            if lang == "it"
            else r"\bsignificant(?:ly)?\b"
        )
        raw_context = " ".join(
            raw_lines[idx]
            for idx in range(max(0, n - 2), min(len(raw_lines), n + 1))
        )
        for m in re.finditer(sig_rx, t, re.I):
            window = t[max(0, m.start() - 140) : m.end() + 140]
            if not STATS_CONTEXT.search(window) and not STATS_CONTEXT.search(raw_context):
                if profile == "quantitative":
                    hint = (
                        "In prosa quantitativa 'significativo' richiama un test statistico: affianca test/stima o usa 'ampio'/'marcato'/'rilevante'."
                        if lang == "it"
                        else "In quantitative prose 'significant' implies a statistical test: pair with the statistic or use 'substantial'/'marked'."
                    )
                    findings.append(Finding(n, "P0", "unsupported-significance", 2.0, m.group(0), hint))
                else:
                    hint = (
                        "[Profilo non quantitativo] Verifica se 'significativo' è generico: se possibile indica la grandezza o la proprietà concreta."
                        if lang == "it"
                        else "[Non-quantitative profile] Check if 'significant' is vague filler; state the concrete magnitude or property if helpful."
                    )
                    findings.append(Finding(n, "P2", "vague-significance", 0.5, m.group(0), hint))

        # Check bold-colon report bullets in narrative text
        if re.match(r"^\s*[-*]\s+\*\*[^*]{2,45}:\*\*", t):
            findings.append(
                Finding(
                    n,
                    "P1",
                    "bold-colon-bullet",
                    1.0,
                    t.strip()[:60],
                    "Report-style bold-colon bullet: convert to continuous academic prose unless a structured list is required.",
                )
            )

        # Check long parenthetical asides (non-citation, >12 words inside parentheses)
        for pm in re.finditer(r"\(([^()]{65,})\)", t):
            inside = pm.group(1)
            if not re.search(r"\b(?:19|20)\d{2}\b", inside) and not STATS_CONTEXT.search(inside):
                if len(inside.split()) >= 12:
                    findings.append(
                        Finding(
                            n,
                            "P2",
                            "parenthetical-overload",
                            1.0,
                            pm.group(0)[:70] + ("..." if len(pm.group(0)) > 70 else ""),
                            "Long parenthetical aside: weave conditions or caveats into a main or relative clause.",
                        )
                    )

    # Paragraph-level checks (gerundite & concessive waltz in Italian, paragraph CV)
    raw_paras = split_paragraphs_raw(text)
    prose_paras: list[tuple[int, str]] = []
    for start, raw_p in raw_paras:
        if raw_p.lstrip().startswith(("#", "|", "\\begin", "```", "<!--")):
            continue
        cleaned = " ".join(t for _, t in extract_prose_lines(raw_p, mask_quotes=True, is_latex=latex))
        if len(cleaned.split()) >= 15:
            prose_paras.append((start, cleaned))

    if lang == "it":
        concessive_open_rx = re.compile(
            r"^(?:certo|è vero che|sebbene|benché|nonostante|sì,|indubbiamente|pur\b).{0,160}\b(?:ma|tuttavia|eppure|cionondimeno|nondimeno)\b",
            re.I,
        )
        concessive_run: list[int] = []
        for start, ptext in prose_paras:
            if concessive_open_rx.match(ptext.strip()):
                concessive_run.append(start)
            else:
                if len(concessive_run) >= 2:
                    findings.append(
                        Finding(
                            concessive_run[0],
                            "P1",
                            "concessive-waltz",
                            2.0,
                            f"{len(concessive_run)} capoversi consecutivi (L{concessive_run[0]}–L{concessive_run[-1]})",
                            "Valzer concessivo: riserva la concessione a obiezioni reali e nominate; altrove afferma direttamente.",
                        )
                    )
                concessive_run = []
            gerunds = re.findall(
                r"\b[a-zàèéìòù]{4,}(?:ando|endo)\b",
                ptext.lower(),
            )
            # Filter common non-gerund nouns/words ending in -ando/-endo
            gerunds = [g for g in gerunds if g not in {"quando", "secondo", "mondo", "fondo", "bando", "comando", "dividendo", "referendum"}]
            if len(gerunds) >= 3:
                findings.append(
                    Finding(
                        start,
                        "P1",
                        "gerundite",
                        1.5,
                        ", ".join(gerunds[:4]),
                        f"{len(gerunds)} gerundi nello stesso capoverso: sciogli i gerundi pleonastici in proposizioni esplicite.",
                    )
                )
        if len(concessive_run) >= 2:
            findings.append(
                Finding(
                    concessive_run[0],
                    "P1",
                    "concessive-waltz",
                    2.0,
                    f"{len(concessive_run)} capoversi consecutivi (L{concessive_run[0]}–L{concessive_run[-1]})",
                    "Valzer concessivo: riserva la concessione a obiezioni reali e nominate; altrove afferma direttamente.",
                )
            )

    sentences = split_sentences(" ".join(prose.split()))
    lengths = [len(s.split()) for s in sentences]
    rhythm: dict[str, float | int | str] = {
        "language": lang,
        "words": n_words,
        "sentences": len(sentences),
        "paragraphs": len(prose_paras),
    }
    penalty = 0.0

    if len(lengths) >= 10 and n_words >= 250:
        mean = statistics.mean(lengths)
        sd = statistics.pstdev(lengths)
        cv = sd / mean if mean else 0.0
        rhythm["mean_sentence_words"] = round(mean, 1)
        rhythm["sentence_length_cv"] = round(cv, 2)
        if cv < 0.25:
            penalty += 5.0
            findings.append(
                Finding(
                    0,
                    "P2",
                    "monotone-rhythm",
                    0.0,
                    f"CV={cv:.2f}",
                    "Uniform sentence lengths: mix short declarative findings with longer explanatory periods.",
                )
            )
        trans_rx = IT_TRANSITION_START if lang == "it" else EN_TRANSITION_START
        starts = sum(bool(trans_rx.match(s)) for s in sentences)
        share = starts / len(sentences)
        rhythm["transition_start_share"] = round(share, 2)
        if share > 0.20:
            penalty += 4.0
            findings.append(
                Finding(
                    0,
                    "P2",
                    "transition-overuse",
                    0.0,
                    f"{share:.0%} of sentences",
                    "High share of sentence-initial transition adverbs: let logic and topic-comment links carry connections.",
                )
            )
        openers = [" ".join(s.split()[:2]).lower() for s in sentences]
        top_opener, top_count = Counter(openers).most_common(1)[0]
        if top_count >= max(3, len(sentences) // 5):
            penalty += 2.0
            findings.append(
                Finding(
                    0,
                    "P2",
                    "repeated-opener",
                    0.0,
                    f"'{top_opener}' x{top_count}",
                    "Repeated sentence opener: vary paragraph/sentence attacks where parallelism is not required.",
                )
            )
        # Local metronome check: 4+ consecutive sentences with near-identical length (spread <= 4, mean >= 12)
        monotone_runs = 0
        i = 0
        while i <= len(lengths) - 4:
            window = lengths[i : i + 4]
            if max(window) - min(window) <= 4 and statistics.mean(window) >= 12:
                monotone_runs += 1
                i += 4
            else:
                i += 1
        rhythm["monotone_sentence_runs"] = monotone_runs
        if monotone_runs >= 1:
            penalty += min(4.0, monotone_runs * 2.0)
            findings.append(
                Finding(
                    0,
                    "P2",
                    "monotone-run",
                    0.0,
                    f"{monotone_runs} run(s) of 4+ near-equal sentences",
                    "Local metronome cadence: pair short declarative findings with longer qualifying periods.",
                )
            )

    if len(prose_paras) >= 3:
        closer_rx = (
            re.compile(
                r"^(?:in sintesi|nel complesso|complessivamente|in conclusione|in definitiva|in breve|"
                r"questi risultati (?:confermano|dimostrano|mostrano) quindi|pertanto,\s+(?:si può|questo))\b",
                re.I,
            )
            if lang == "it"
            else re.compile(
                r"^(?:overall|in summary|taken together|ultimately|in conclusion|in short|"
                r"together,\s+these (?:findings|results))\b",
                re.I,
            )
        )
        closer_lines: list[int] = []
        for start, ptext in prose_paras:
            psents = split_sentences(ptext)
            if len(psents) >= 2 and closer_rx.match(psents[-1].strip()):
                closer_lines.append(start)
        rhythm["summary_closers"] = len(closer_lines)
        if len(closer_lines) >= 2:
            penalty += min(4.0, len(closer_lines) * 1.5)
            findings.append(
                Finding(
                    closer_lines[0],
                    "P2",
                    "summary-closer-pattern",
                    0.0,
                    f"{len(closer_lines)} paragraphs close with wrap-up formulas (L{closer_lines[0]}…)",
                    "Repeated didactic paragraph closers: end on concrete evidence, a boundary, or an implication instead of summarizing.",
                )
            )

    if len(prose_paras) >= 4:
        plen = [len(p.split()) for _, p in prose_paras]
        pcv = statistics.pstdev(plen) / statistics.mean(plen)
        rhythm["paragraph_length_cv"] = round(pcv, 2)
        if pcv < 0.15:
            penalty += 3.0
            findings.append(
                Finding(
                    0,
                    "P2",
                    "uniform-paragraphs",
                    0.0,
                    f"CV={pcv:.2f}",
                    "Near-identical paragraph lengths: size paragraphs asymmetrically to the weight of their content.",
                )
            )

    dashes = len(re.findall(r"—|(?<=\w) -- (?=\w)|(?<=\w)---(?=\w)", prose))
    per_k = dashes / n_words * 1000
    rhythm["em_dashes_per_1000_words"] = round(per_k, 1)
    dash_limit = 3.0 if lang == "it" else 6.0
    if dashes >= 3 and per_k > dash_limit:
        penalty += min(6.0, per_k - dash_limit)
        findings.append(
            Finding(
                0,
                "P2",
                "em-dash-cluster",
                0.0,
                f"{dashes} em dashes ({per_k:.1f}/1k words)",
                "Replace clustered em dashes with commas, colons, parentheses, or full stops.",
            )
        )

    triad_rx = (
        r"\b[a-zàèéìòù]{3,}, [a-zàèéìòù]{3,} e [a-zàèéìòù]{3,}\b"
        if lang == "it"
        else r"\b[a-z]{3,}, [a-z]{3,},? and [a-z]{3,}\b"
    )
    triads = len(re.findall(triad_rx, prose, re.I))
    rhythm["triads_per_1000_words"] = round(triads / n_words * 1000, 1)
    if triads >= 4 and (triads / n_words * 1000) > 8.0:
        penalty += 3.0
        findings.append(
            Finding(
                0,
                "P2",
                "rule-of-three",
                0.0,
                f"{triads} triads",
                "Frequent three-item runs: keep only items backed by evidence or real distinction.",
            )
        )

    bipolar_count = sum(1 for f in findings if f.category == "bipolar-candidate")
    if bipolar_count >= 4 and (bipolar_count / n_words * 1000) > 4.0:
        penalty += min(5.0, bipolar_count - 3)
        findings.append(
            Finding(
                0,
                "P2",
                "bipolar-cluster",
                0.0,
                f"{bipolar_count} bipolar candidates",
                "Frequent negative-parallelism constructions: audit all matches with the Semantic Implication Test.",
            )
        )

    weighted = sum(f.weight for f in findings)
    # Stabilize index on very short excerpts (< 150 words)
    denom = max(n_words, 150)
    index = round(weighted / denom * 1000 + penalty, 1)
    if index < 5:
        band = "clean"
    elif index < 15:
        band = "some-slop"
    elif index < 30:
        band = "heavy-slop"
    else:
        band = "severe-slop"

    by_sev = dict(Counter(f.severity for f in findings))
    by_cat = dict(Counter(f.category for f in findings))
    sev_order = {"P0": 0, "P1": 1, "P2": 2}
    ordered = sorted(findings, key=lambda f: (sev_order.get(f.severity, 9), f.line, -f.weight))
    return {
        "slop_index": index,
        "band": band,
        "note": "Heuristic writing-quality signals for editorial review, not an authorship verdict.",
        "by_severity": by_sev,
        "by_category": by_cat,
        "rhythm": rhythm,
        "findings": [asdict(f) for f in ordered],
    }


# ---------------------------------------------------------------------------
# Mode 2: --claims content pre-pass (IT + EN)
# ---------------------------------------------------------------------------

EVIDENCE_SIGNALS: list[tuple[str, str]] = [
    ("number", r"(?<![\w.])\d+(?:[.,]\d+)?\s?(?:%|x|×)?(?![\w])"),
    (
        "citation",
        r"\\cite[tp]?\*?(?:\[[^\]]*\])*\{|\[\d+(?:[,\u2013-]\s?\d+)*\]|"
        r"\([A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'-]+(?: (?:et al\.|e |& )[A-ZÀ-ÖØ-Þ]?[A-Za-zÀ-ÖØ-öø-ÿ'-]*)?,? \d{4}[a-z]?\)|"
        r"\bet al\.",
    ),
    (
        "display-or-section-ref",
        r"\b(?:Fig(?:ur[ae]s?)?\.?|Tab(?:ell[ae]|les?)?\.?|Eq(?:uazion[ei]|uations?|s)?\.?|"
        r"Sez(?:ion[ei])?\.?|Sections?|Cap(?:itol[oi])?\.?|Appendic[ei]|Appendix|Ipotesi)\s+[A-Z]?\d+[a-z]?\b|"
        r"\bH\d+[a-z]?\b|"
        r"\\(?:ref|eqref|autoref|cref)\{",
    ),
    ("acronym", r"\b[A-Z]{2,}[a-z0-9-]*\b"),
    ("named-term", r"(?<=[a-zàèéìòù,;] )[A-ZÀ-ÖØ-Þ][a-zàèéìòù]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*(?: [A-ZÀ-ÖØ-Þ][a-zàèéìòù]+)*\b"),
]
MIN_PARAGRAPH_WORDS = 40


def paragraph_claims_audit(text: str, path: str = "") -> list[dict]:
    latex = is_latex_text(text, path)
    out: list[dict] = []
    for start, raw in split_paragraphs_raw(text):
        if raw.lstrip().startswith(("|", "\\begin", "```", "#", "<!--")):
            continue
        prose = " ".join(t for _, t in extract_prose_lines(raw, mask_quotes=False, is_latex=latex))
        words = len(prose.split())
        if words < MIN_PARAGRAPH_WORDS:
            continue
        signals = [name for name, pat in EVIDENCE_SIGNALS if re.search(pat, raw)]
        if not signals:
            first = split_sentences(prose)[0][:100] if split_sentences(prose) else prose[:100]
            out.append(
                {
                    "line": start,
                    "words": words,
                    "starts": first,
                    "note": (
                        "No local number, citation, figure/table/hypothesis reference, acronym, or named method: "
                        "verify whether this paragraph is a valid narrative synthesis/method description supported nearby, "
                        "or needs an explicit claim+evidence, merge, cut, or [TO VERIFY]."
                    ),
                }
            )
    return out


# ---------------------------------------------------------------------------
# Mode 3: --first-sentences coherence skeleton
# ---------------------------------------------------------------------------


def first_sentences_report(text: str, path: str = "") -> list[dict]:
    latex = is_latex_text(text, path)
    out: list[dict] = []
    idx = 0
    for start, raw in split_paragraphs_raw(text):
        stripped = raw.lstrip()
        if stripped.startswith("#"):
            out.append({"type": "heading", "line": start, "text": stripped.splitlines()[0].strip()})
            continue
        if stripped.startswith(("|", "\\begin", "```", "<!--")):
            continue
        prose = " ".join(t for _, t in extract_prose_lines(raw, mask_quotes=False, is_latex=latex))
        if len(prose.split()) < 10:
            continue
        idx += 1
        sents = split_sentences(prose)
        first = sents[0] if sents else prose[:140]
        out.append({"type": "paragraph", "index": idx, "line": start, "words": len(prose.split()), "first_sentence": first})
    return out


# ---------------------------------------------------------------------------
# Mode 4: --compare OLD NEW preservation check
# ---------------------------------------------------------------------------


def extract_anchors(text: str) -> dict[str, Counter]:
    # Numbers with optional leading comparison operator / sign and trailing %
    nums = Counter(
        re.sub(r"\s+", " ", m.group(0).strip())
        for m in re.finditer(
            r"(?:[<>≤≥=]\s*)?[+\-−]?(?<![A-Za-z_])\d+(?:[.,]\d+)?\s?%?",
            text,
        )
    )
    # Direct quotations (verbatim protection check, single- and multi-line, no length cap)
    quotes = Counter(
        re.sub(r"\s+", " ", m.group(0).strip())
        for m in re.finditer(
            r'«[^»]{2,}»|“[^”]{2,}”|"(?:[^"\n]|\n(?!\s*\n)){2,}"',
            text,
            flags=re.S,
        )
    )
    # Citations:
    # 1. LaTeX / BibLaTeX commands (\cite, \citep, \citet, \autocite, \textcite, \parencite, \footcite, \fullcite)
    # 2. Parenthetical author-year including multi-author (Rossi & Bianchi, 2022; Rossi e Bianchi, 2022)
    # 3. Narrative author-year: Rossi (2022), Rossi et al. (2022), Rossi & Bianchi (2022), Rossi e Bianchi (2022)
    # 4. Numeric bracket citations: [12], [1, 3-5]
    author_tok = r"[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'-]+"
    author_group = rf"{author_tok}(?:(?:\s*(?:,|&|and|e)\s*{author_tok})*|\s+et\s+al\.)"
    latex_cites = re.findall(
        r"\\(?:auto|text|paren|foot|full|smart|super)?cite[tp]?\*?(?:\[[^\]]*\])*\{([^}]+)\}",
        text,
    )
    author_year = rf"{author_group}(?:,\s*|\s+)\d{{4}}[a-z]?"
    page_locator = r"(?:\s*,\s*pp?\.\s*\d+(?:[-–]\d+)?)?"
    paren_cites = re.findall(
        rf"\(({author_year}{page_locator}(?:\s*;\s*{author_year}{page_locator})*)\)",
        text,
    )
    narrative_cites = [
        f"{a} ({y})"
        for a, y in re.findall(rf"\b({author_group})\s*\((\d{{4}}[a-z]?)\)", text)
    ]
    numeric_cites = re.findall(r"\[(\d+(?:[,\u2013-]\s?\d+)*)\]", text)
    cites = Counter(
        re.sub(r"\s+", " ", c.strip())
        for c in (latex_cites + paren_cites + narrative_cites + numeric_cites + re.findall(r"(?<![\w.])@[\w:./+-]*[\w+-]",text))
    )
    # Display / appendix / hypothesis references
    refs = Counter(
        m.group(0).strip()
        for m in re.finditer(
            r"\b(?:Fig(?:ur[ae]s?)?\.?|Tab(?:ell[ae]|les?)?\.?|Eq(?:uazion[ei]|uations?|s)?\.?|Ipotesi)\s*[A-Z]?\d+[a-z]?\b|"
            r"\b(?:Appendic[ei]|Appendix)\s+(?:[A-Z]\d*|\d+)\b|"
            r"\bH\d+[a-z]?\b",
            text,
        )
    )
    placeholders = Counter(
        re.findall(r"\[(?:TO VERIFY|DA VERIFICARE|TBD|TODO)[^\]]*\]", text, re.I)
    )
    return {
        "numbers": nums,
        "quotes": quotes,
        "citations": cites,
        "display_refs": refs,
        "placeholders": placeholders,
    }


def _extract_number_contexts(text: str) -> list[tuple[str, str]]:
    """Pair each numeric token with the preceding label/clause snippet to flag swapped attributions."""
    pairs: list[tuple[str, str]] = []
    num_rx = re.compile(r"(?:[<>≤≥=]\s*)?[+\-−]?(?<![A-Za-z_])\d+(?:[.,]\d+)?\s?%?")
    for m in num_rx.finditer(text):
        num = re.sub(r"\s+", " ", m.group(0).strip())
        prefix = text[max(0, m.start() - 55) : m.start()]
        # Keep colons and table cell labels intact so 'Gruppo A: 20%' and '| Gruppo A | 20% |' retain the label
        prefix = re.split(r"[.;!?\n,]", prefix)[-1]
        tokens = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ0-9]+", prefix.lower())
        ctx = " ".join(tokens[-3:]) if tokens else ""
        if ctx:
            pairs.append((num, ctx))
    return pairs


# Surface cues only. Keep the sequence to catch swaps between clauses.
CUES = {
    "negation": r"non|mai|nessun[oa]?|senza|neither|no|never|not|without|cannot|\w+n['’]t",
    "increase": r"aument\w*|cresce\w*|maggiore|superiore|increas\w*|higher|more|rose|greater",
    "decrease": r"diminui\w*|riduc\w*|ridott\w*|cal[oa]|inferiore|minore|decreas\w*|lower|less|fell|reduc\w*",
    "modal": r"potrebbe(?:ro)?|può|possono|suggerisc\w*|probabil\w*|may|might|could|suggest\w*|possibly|likely",
    "causal": r"caus[ae]\w*|determina\w*|provoca\w*|produce\w*|leads? to|led to|results? in",
    "association": r"associat\w*|correlat\w*|linked to",
    "aggregation": r"collectively|separately|individually|jointly|ciascun[oa]?|congiuntamente|separatamente|collettivamente|individualmente",
    "scope": r"solo|soltanto|tutt[ie]|alcun[ie]|only|all|some",
}


def semantic_cues(text):
    found = []
    for category, pattern in CUES.items():
        for match in re.finditer(r"\b(?:" + pattern + r")\b", text, re.I):
            found.append((match.start(), category + ":" + match.group().casefold()))
    for match in re.finditer(r"(?i)(?:secondo|according to)\s+([\w’'-]+)|([\w’'-]+)\s+(?:sostiene|afferma|argues|reports)\b", text):
        found.append((match.start(), "author:" + (match[1] or match[2]).casefold()))
    for match in re.finditer(r"\d+(?:[.,]\d+)?\s*(?:kg|mg|g|µg|mL|L|mm|cm|km|m|ms|s|min|h|anni|mesi|giorni|years?|months?|days?|EUR|USD|punti percentuali|percentage points)\b|\d+(?:[.,]\d+)?\s*[%€$]", text):
        found.append((match.start(), "unit:" + re.sub(r"\s+", "", match.group())))
    return [cue for _, cue in sorted(found)]


def relation_signals(text):
    """Flag polarity or ordering changes without claiming semantic equivalence."""
    tokens = []
    for m in re.finditer(r"\b(?:entro(?: il)?|prima del(?:la)?|fino a(?:l(?:la)?)?|non oltre|consentivano|consentito|up to|no later than|prior to|by the end of|until|at least|at most|more than|less than|fewer than|no more than|almeno|al massimo|oltre|meno di|più di|prima di|dopo|before|after|unless|except|tranne|salvo|esclus[ioa]|inclus[ioa]|must|should|deve|dovrebbe|unlikely|improbabile|likely|probabile|nearly|almost|quasi|circa|approximately|roughly|always|sempre|rarely|raramente|never|mai|rather than|anziché|sufficient\w*|necessari\w*|necessary)\b",text,re.I):
        tokens.append(m.group().casefold())
    return tokens


def moved_relations(old,new):
    # A pure reordering of the same words can reverse who acted on whom.
    def words(t):
        return re.findall(r"[\w’'-]+",t.casefold())
    a,b=words(old),words(new)
    if not (len(a)>=3 and a!=b and Counter(a)==Counter(b)):
        return False
    # Moving an intact initial temporal adjunct to the end is often benign.
    for front,back in ((old,new),(new,old)):
        match=re.match(r"^(before |after |prima di |dopo )([^,]+),\s*(.+)",front,re.I)
        if match and words(match[3]+" "+match[1]+match[2])==words(back):
            return False
    return True


def contextual_changes(old,new):
    """Review candidates for omitted restrictions and redistributed predicates."""
    def words(t):
        return re.findall(r"[^\W\d_]+",t.casefold())
    def content(t):
        return [w for w in words(t) if len(w)>=4 and w not in {
            'della','dalla','degli','dello','delle','dalla','degli','sono','hanno',
            'from','that','this','were','with','their','have','which','been'}]
    a,b=content(old),content(new)
    if a==b:
        return []
    flags=[]
    if len(a)>=4 and len(b)>=4 and Counter(a)==Counter(b) and Counter(words(old))!=Counter(words(new)):
        flags.append("content terms reordered, verify attribution")
    def pairs(t):
        return [set(content(s)) for s in re.split(r"(?<=[.!?])\s+",t) if content(s)]
    def speakers(t):
        return re.findall(r"\b([\w’'-]+)\s+(?:reports?|reported|argued|claims?|observed|found|criticized|questioned|attribuisce|afferma|ritiene|riporta|osserva|contesta|sostiene)\b",t.casefold())
    if speakers(old) and speakers(new) and speakers(old)!=speakers(new):
        flags.append("reporting subject changed")
    x,y=pairs(old),pairs(new)
    if len(x)==len(y) and len(x)>1:
        for i,(before,after) in enumerate(zip(x,y)):
            moved=before-after
            if moved and any(moved & (y[j]-x[j]) for j in range(len(x)) if j!=i):
                flags.append("term moved between sentences, check who did what")
                break
    # Reordering distinct names can swap actors even if the verb also changes.
    def entities(t):
        names = re.findall(r"\b[A-ZÀ-ÖØ-Þ][\w’'-]+\b",t)
        return [s for s in names if s.casefold() not in {
            'the','in','on','at','according','secondo','per','nel','nella',
            'un','una','il','la','gli','le','lo','dei','della','from','by'}]
    first,second=entities(old),entities(new)
    left,right=Counter(first),Counter(second)
    shared={s for s in left.keys() & right.keys() if left[s]==right[s]==1}
    if len(shared)>=2 and [s for s in first if s in shared]!=[s for s in second if s in shared]:
        flags.append("named entities reordered, verify actor and object")
    def count_units(t):
        return re.findall(r"\b(?:quant[ie]|how many|number of|numero di)\s+([\w’-]+)",t.casefold())
    if count_units(old) and count_units(new) and count_units(old)!=count_units(new):
        flags.append("counted entity changed")
    def restrictions(t):
        # Complement clauses after reporting verbs often introduce removable framing.
        t=re.sub(r"\b(?:sottolineare|ricordare|osservare|notare|segnalare|evidenziare|precisare)\s+che\b","",t,flags=re.I)
        return len(re.findall(r"\b(?:che|cui|purché|a condizione che|who|whose|provided that|unless|restricted to|limited to|limitat[aoie] a)\b",t,re.I))
    if restrictions(old)!=restrictions(new) and abs(len(a)-len(b))>=2:
        flags.append("possible restriction added or removed")
    def temporal(t):
        return [content(t[:m.start()])[-2:] for m in re.finditer(r'\b(?:prima di|dopo|before|after|until|fino a)\b',t,re.I)]
    if temporal(old)!=temporal(new) and temporal(old) and temporal(new) and Counter(a)!=Counter(b):
        flags.append("time qualifier attached to different wording")
    def targets(t):
        return re.findall(r"\b(?:from|into|among|between|verso|tra|fra|dal|dalla|dai|dalle|dagli)\s+(?:the\s+|gli\s+|le\s+|i\s+)?([^\W\d_]{4,})",t.casefold())
    if targets(old) and targets(new) and targets(old)!=targets(new):
        flags.append("object or population of a relation changed")
    return flags


def compare_preservation(
    old_text: str,
    new_text: str,
    coverage: dict[str, str] | None = None,
) -> dict:
    # Ignore typographic runs while keeping line boundaries and table separators.
    old_text = re.sub(r"[ \u00a0\u202f]+", " ", old_text)
    new_text = re.sub(r"[ \u00a0\u202f]+", " ", new_text)
    before = extract_anchors(old_text)
    after = extract_anchors(new_text)
    report: dict[str, dict[str, list[str]]] = {}
    has_drift = False
    for key in ("numbers", "quotes", "citations", "display_refs", "placeholders"):
        dropped = list((before[key] - after[key]).elements())
        added = list((after[key] - before[key]).elements())
        if dropped or added:
            has_drift = True
        report[key] = {"dropped": dropped, "added": added}

    # Heuristic swap check: same numbers preserved, but local preceding entity/label swapped
    attribution_shifts: list[str] = []
    if not report["numbers"]["dropped"] and not report["numbers"]["added"]:
        old_ctx = _extract_number_contexts(old_text)
        new_ctx = _extract_number_contexts(new_text)
        if len(old_ctx) >= 2 and len(old_ctx) == len(new_ctx):
            old_map = Counter(old_ctx)
            new_map = Counter(new_ctx)
            if old_map != new_map:
                old_by_ctx: dict[str, list[str]] = {}
                new_by_ctx: dict[str, list[str]] = {}
                for num, ctx in old_ctx:
                    old_by_ctx.setdefault(ctx, []).append(num)
                for num, ctx in new_ctx:
                    new_by_ctx.setdefault(ctx, []).append(num)
                for ctx, old_nums in old_by_ctx.items():
                    if ctx in new_by_ctx and sorted(old_nums) != sorted(new_by_ctx[ctx]):
                        attribution_shifts.append(
                            f"'{ctx}': {old_nums} -> {new_by_ctx[ctx]}"
                        )

    old_cues, new_cues = semantic_cues(old_text), semantic_cues(new_text)
    old_cues += relation_signals(old_text)
    new_cues += relation_signals(new_text)
    new_cues.extend(contextual_changes(old_text,new_text))
    if moved_relations(old_text,new_text):
        new_cues.append("word order changed, check roles and scope")
    if old_cues != new_cues:
        report["semantic_cues"] = {
            "dropped": list((Counter(old_cues) - Counter(new_cues)).elements()),
            "added": list((Counter(new_cues) - Counter(old_cues)).elements()),
        }
        if not any(report["semantic_cues"].values()):
            report["semantic_cues"]["added"] = ["cue order changed"]
    if has_drift:
        status = "changes-detected"
    elif attribution_shifts:
        status = "attribution-shift-suspect"
    elif old_cues != new_cues:
        status = "semantic-review-required"
    else:
        status = "numeric-tokens-preserved"

    cov_report = dict(coverage or {"body": "checked", "tables": "checked", "footnotes": "n/a", "endnotes": "n/a"})
    cov_report["citation_extraction"] = "heuristic-partial"
    cov_report["semantic_verification"] = "required"

    return {
        "status": status,
        "semantic_verification_required": True,
        "coverage": cov_report,
        "attribution_shifts": attribution_shifts,
        "note": (
            "IT/EN cue and token check only (signed numbers/operators, verbatim quotes, heuristic citations, display refs, placeholders). "
            "Passing this check is NOT semantic approval: verify attribution, units, negation, modality, scope, and causal force manually."
        ),
        "diff": report,
    }


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def main() -> int:
    default_profile = {
        "experimental-thesis-supreme": "quantitative",
        "compilative-thesis-supreme": "qualitative",
    }.get(Path(__file__).resolve().parents[1].name, "general")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path", nargs="?", help="file (.md .tex .txt .docx) or - for stdin")
    ap.add_argument("--lang", choices=("auto", "it", "en"), default="auto", help="language mode (default: auto)")
    ap.add_argument(
        "--profile",
        choices=("quantitative", "qualitative", "technical", "general"),
        default=default_profile,
        help=f"document profile controlling statistical-significance strictness (default: {default_profile})",
    )
    ap.add_argument("--json", action="store_true", help="emit JSON output")
    ap.add_argument("--claims", action="store_true", help="content pre-pass: flag 40+ word paragraphs with no visible evidence anchor")
    ap.add_argument("--first-sentences", action="store_true", help="print opening sentence of each paragraph in sequence")
    ap.add_argument("--compare", nargs=2, metavar=("BEFORE", "AFTER"), help="compare preserved numbers, citations, and display refs")
    ap.add_argument("--max", type=float, default=15.0, help="exit 1 if slop index exceeds this threshold (default: 15)")
    args = ap.parse_args()

    if args.compare:
        try:
            old_t, cov_old = read_input_with_coverage(args.compare[0], include_tables=True)
            new_t, cov_new = read_input_with_coverage(args.compare[1], include_tables=True)
        except (OSError, UnicodeDecodeError, KeyError, zipfile.BadZipFile, ET.ParseError, ValueError) as exc:
            print(f"error: cannot read comparison inputs: {exc}", file=sys.stderr)
            return 2
        merged_cov = {
            k: old if (old := cov_old.get(k, "n/a")) == (new := cov_new.get(k, "n/a")) else f"{old}/{new}"
            for k in cov_old.keys() | cov_new.keys()
        }
        res = compare_preservation(old_t, new_t, coverage=merged_cov)
        if args.json:
            print(json.dumps(res, indent=2, ensure_ascii=False))
        else:
            print(f"Preservation check: {res['status']}")
            cov = res["coverage"]
            print(
                f"Coverage: body={cov['body']}, tables={cov['tables']}, "
                f"footnotes={cov['footnotes']}, endnotes={cov['endnotes']}, "
                f"citations={cov['citation_extraction']}, semantic={cov['semantic_verification']}"
            )
            if "other_docx_parts" in cov:
                print(f"Other DOCX parts: {cov['other_docx_parts']}")
            for k, d in res["diff"].items():
                if d["dropped"] or d["added"]:
                    print(f"  [{k}] dropped={d['dropped']}  added={d['added']}")
            if res.get("attribution_shifts"):
                for shift in res["attribution_shifts"]:
                    print(f"  [attribution-shift-suspect] {shift}")
            print(res["note"])
        return 1 if res["status"] != "numeric-tokens-preserved" else 0

    if not args.path:
        ap.error("provide a file path (or - for stdin), or use --compare BEFORE AFTER")

    try:
        text = read_input(args.path)
    except (OSError, UnicodeDecodeError, KeyError, zipfile.BadZipFile, ET.ParseError, ValueError) as exc:
        print(f"error: cannot read {args.path}: {exc}", file=sys.stderr)
        return 2

    if args.claims:
        empty = paragraph_claims_audit(text, path=args.path)
        if args.json:
            print(json.dumps({"empty_paragraphs": empty}, indent=2, ensure_ascii=False))
        else:
            for e in empty:
                print(f"line {e['line']:>4}  ({e['words']} words)  \"{e['starts']}...\"\n{'':>12}-> {e['note']}")
            print(f"\n{len(empty)} paragraph(s) with no local evidence anchor (heuristic pre-pass)")
        return 0

    if args.first_sentences:
        seq = first_sentences_report(text, path=args.path)
        if args.json:
            print(json.dumps({"sequence": seq}, indent=2, ensure_ascii=False))
        else:
            for item in seq:
                if item["type"] == "heading":
                    print(f"\nline {item['line']:>4}  {item['text']}")
                else:
                    print(f"  P{item['index']:<3} (L{item['line']}, {item['words']}w): {item['first_sentence']}")
        return 0

    result = analyse(text, lang_opt=args.lang, path=args.path, profile=args.profile)
    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        for f in result["findings"]:
            where = f"line {f['line']}" if f["line"] else "whole text"
            print(f"[{f['severity']}] {where:>10}  ({f['category']}) {f['match']}\n{'':>16}-> {f['hint']}")
        r = result["rhythm"]
        extras = ", ".join(f"{k}={v}" for k, v in r.items() if k not in ("words", "sentences", "language"))
        print(
            f"\nSlop index {result['slop_index']} ({result['band']}) · lang={r['language']} · "
            f"{r['words']} words, {r['sentences']} sentences"
            + (f" · {extras}" if extras else "")
        )
        print(result["note"])
    return 1 if result["slop_index"] > args.max else 0


if __name__ == "__main__":
    sys.exit(main())
