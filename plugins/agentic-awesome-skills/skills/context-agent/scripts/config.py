"""
Configuração centralizada do Context Agent.
Todos os paths, constantes e limites usados pelos demais módulos.
"""

import os
from pathlib import Path

# ── Raízes ──────────────────────────────────────────────────────────
CONTEXT_AGENT_ROOT = Path(__file__).resolve().parents[1]
SKILLS_ROOT = CONTEXT_AGENT_ROOT.parent

# Keep one dedicated private directory per project. Never discover host memory.
DATA_DIR = Path(os.environ.get("CONTEXT_AGENT_DATA", CONTEXT_AGENT_ROOT / "data"))
SESSIONS_DIR = DATA_DIR / "sessions"
ARCHIVE_DIR = DATA_DIR / "archive"
LOGS_DIR = DATA_DIR / "logs"
ACTIVE_CONTEXT_PATH = DATA_DIR / "ACTIVE_CONTEXT.md"
PROJECT_REGISTRY_PATH = DATA_DIR / "PROJECT_REGISTRY.md"
DB_PATH = DATA_DIR / "context.db"


def validate_storage(initializing):
    if not DATA_DIR.is_absolute() or DATA_DIR == DATA_DIR.parent:
        raise ValueError("Use um diretório absoluto e dedicado para CONTEXT_AGENT_DATA.")
    marker = DATA_DIR / ".context-agent"
    if DATA_DIR.is_symlink() or marker.is_symlink():
        raise ValueError("Diretório ou marcador simbólico.")
    if not DATA_DIR.exists() and initializing:
        DATA_DIR.mkdir(mode=0o700, parents=True)
    if not DATA_DIR.is_dir():
        raise ValueError("Execute init antes de usar este diretório.")
    if initializing and not any(DATA_DIR.iterdir()):
        with marker.open("x", encoding="utf-8") as handle:
            handle.write("context-agent-v1\n")
    if not marker.is_file() or marker.read_text(encoding="utf-8") != "context-agent-v1\n":
        raise ValueError("Use init em um diretório vazio. Preserve dados antigos separadamente.")
    for directory in (DATA_DIR, SESSIONS_DIR, ARCHIVE_DIR, LOGS_DIR):
        if directory.is_symlink():
            raise ValueError(f"Link simbólico recusado: {directory}")
        if directory.is_dir():
            for child in directory.iterdir():
                if child.is_symlink() or (child.is_file() and child.stat().st_nlink != 1):
                    raise ValueError(f"Arquivo vinculado recusado: {child}")


# ── Limites ─────────────────────────────────────────────────────────
MAX_ACTIVE_CONTEXT_LINES = 150      # Limite do resumo local
MAX_RECENT_SESSIONS = 5             # Sessões recentes carregadas no briefing
ARCHIVE_AFTER_SESSIONS = 20         # Arquivar sessões mais antigas que N
MAX_DECISIONS_AGE_DAYS = 30         # Decisões mais velhas são podadas
MAX_SEARCH_RESULTS = 10             # Resultados padrão de busca

# ── Padrões de detecção ────────────────────────────────────────────
# Palavras que indicam decisões no texto
DECISION_MARKERS_PT = [
    "decidimos", "vamos usar", "optamos por", "escolhemos",
    "a decisão foi", "ficou decidido", "definimos que",
    "a abordagem será", "seguiremos com",
]
DECISION_MARKERS_EN = [
    "we decided", "let's use", "we'll go with", "the decision is",
    "we chose", "going with", "the approach will be", "decided to",
]
DECISION_MARKERS = DECISION_MARKERS_PT + DECISION_MARKERS_EN

# Palavras que indicam tarefas pendentes
PENDING_MARKERS_PT = [
    "falta", "ainda precisa", "pendente", "todo:", "TODO:",
    "depois vamos", "próximo passo", "faltando",
]
PENDING_MARKERS_EN = [
    "todo:", "TODO:", "still need", "pending", "next step",
    "remaining", "left to do", "needs to be done",
]
PENDING_MARKERS = PENDING_MARKERS_PT + PENDING_MARKERS_EN

# Ferramentas que modificam arquivos (para detectar files_modified)
FILE_MODIFYING_TOOLS = {"Edit", "Write", "NotebookEdit"}
FILE_READING_TOOLS = {"Read", "Glob", "Grep"}

# ── Projetos conhecidos ────────────────────────────────────────────
# Mapeamento de subdiretórios de SKILLS_ROOT para nomes de projeto
KNOWN_PROJECTS = {
    "instagram": "Instagram Integration",
    "juntas-comerciais": "Juntas Comerciais Scraper",
    "whatsapp-cloud-api": "WhatsApp Cloud API",
    "context-agent": "Context Agent",
}
