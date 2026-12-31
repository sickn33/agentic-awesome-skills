"""Configuração local da CLI de geração de imagens com a API Gemini."""

from pathlib import Path
import os

# =============================================================================
# PATHS
# =============================================================================

ROOT_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT_DIR / "scripts"
DATA_DIR = ROOT_DIR / "data"
OUTPUTS_DIR = DATA_DIR / "outputs"
REFERENCES_DIR = ROOT_DIR / "references"
ASSETS_DIR = ROOT_DIR / "assets"


def get_api_key() -> str | None:
    """Usa apenas a chave do projeto selecionado, sem alternar contas."""
    key = os.environ.get("GEMINI_API_KEY")
    if key is not None:
        return key.strip() or None
    env_file = ROOT_DIR / ".env"
    if env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            name, sep, value = line.partition("=")
            if sep and name.strip() == "GEMINI_API_KEY":
                return value.strip().strip('"').strip("'") or None
    return None


# Capacidades expostas pela CLI. Verifique o acesso e os preços no projeto.
MODELS = {
    "gemini-3.1-flash-image": {
        "id": "gemini-3.1-flash-image",
        "description": "Gemini 3.1 Flash Image",
        "resolutions": ("1K", "2K", "4K"),
    },
    "gemini-flash-image": {
        "id": "gemini-2.5-flash-image",
        "description": "Gemini 2.5 Flash Image",
        "resolutions": ("1K",),
    },
    "gemini-pro-image": {
        "id": "gemini-3-pro-image",
        "description": "Gemini 3 Pro Image",
        "resolutions": ("1K", "2K", "4K"),
        "max_reference_total": 14,
    },
}

DEFAULT_MODEL = os.environ.get("GEMINI_DEFAULT_MODEL", "gemini-3.1-flash-image")

# =============================================================================
# FORMATOS DE IMAGEM — Todos os aspect ratios oficiais
# =============================================================================

IMAGE_FORMATS = {
    "square": {
        "aspect_ratio": "1:1",
        "description": "Feed Instagram, Facebook, perfis, produtos",
        "use_cases": ["instagram feed", "facebook post", "profile", "product"],
    },
    "portrait-34": {
        "aspect_ratio": "3:4",
        "description": "Instagram portrait, Pinterest pins",
        "use_cases": ["instagram portrait", "pinterest", "card"],
    },
    "portrait-45": {
        "aspect_ratio": "4:5",
        "description": "Instagram optimal portrait (mais area visivel no feed)",
        "use_cases": ["instagram optimal", "social media portrait"],
    },
    "portrait-23": {
        "aspect_ratio": "2:3",
        "description": "Retrato classico, posters, A4-like",
        "use_cases": ["poster", "print", "classic portrait"],
    },
    "landscape-43": {
        "aspect_ratio": "4:3",
        "description": "Formato classico fullscreen, apresentacoes",
        "use_cases": ["presentation", "fullscreen", "classic"],
    },
    "landscape-32": {
        "aspect_ratio": "3:2",
        "description": "Formato fotografico classico (35mm)",
        "use_cases": ["photography", "35mm", "classic landscape"],
    },
    "landscape-54": {
        "aspect_ratio": "5:4",
        "description": "Quase quadrado, formato 8x10",
        "use_cases": ["near-square", "8x10", "medium format"],
    },
    "widescreen": {
        "aspect_ratio": "16:9",
        "description": "YouTube thumbnails, banners, desktop, TV",
        "use_cases": ["youtube", "banner", "desktop", "tv", "thumbnail"],
    },
    "ultrawide": {
        "aspect_ratio": "21:9",
        "description": "Ultrawide cinematico, banners panoramicos",
        "use_cases": ["cinematic", "ultrawide", "panoramic banner"],
    },
    "stories": {
        "aspect_ratio": "9:16",
        "description": "Stories, Reels, TikTok, Shorts (vertical)",
        "use_cases": ["stories", "reels", "tiktok", "shorts", "vertical"],
    },
}

# Aliases para facilitar uso
FORMAT_ALIASES = {
    "square": "square",
    "1:1": "square",
    "portrait": "portrait-45",  # Instagram optimal como padrao
    "3:4": "portrait-34",
    "4:5": "portrait-45",
    "2:3": "portrait-23",
    "landscape": "widescreen",
    "16:9": "widescreen",
    "4:3": "landscape-43",
    "3:2": "landscape-32",
    "5:4": "landscape-54",
    "21:9": "ultrawide",
    "stories": "stories",
    "9:16": "stories",
    "reels": "stories",
    "tiktok": "stories",
    "youtube": "widescreen",
    "thumbnail": "widescreen",
    "banner": "widescreen",
    "pinterest": "portrait-23",
    "instagram": "square",
    "instagram-portrait": "portrait-45",
    "feed": "square",
}

DEFAULT_FORMAT = "square"

# =============================================================================
# NIVEIS DE HUMANIZACAO
# =============================================================================

HUMANIZATION_LEVELS = {
    "ultra": {
        "description": "Maximo realismo — parece 100% foto de celular amador",
        "modifiers": [
            "taken with an older model smartphone camera, slight quality reduction",
            "visible image sensor noise and grain, especially in shadows",
            "imperfect framing, noticeably off-center, slightly tilted",
            "natural motion blur from slight hand tremor while taking the photo",
            "visible lens distortion at edges typical of wide phone cameras",
            "unedited, straight from camera roll, no filters applied",
            "candid unposed moment, subject not aware of camera or casually posing",
            "fingerprint smudge slightly visible on lens edge",
            "auto-exposure not quite perfect, slightly over or underexposed areas",
        ],
    },
    "natural": {
        "description": "Equilibrio perfeito — foto casual de celular moderno",
        "modifiers": [
            "taken with a modern smartphone camera, natural quality",
            "subtle ambient light only, no professional flash or ring light",
            "casual framing, not perfectly composed but intentional",
            "real skin texture with visible pores, subtle blemishes, natural color variation",
            "genuine facial expression, natural and relaxed, not a stock photo pose",
            "everyday real-world setting with authentic environmental details",
            "shallow depth of field from phone lens, background naturally blurred",
            "natural color grading, not heavily filtered or processed",
        ],
    },
    "polished": {
        "description": "Natural mas cuidado — celular bom com boa luz",
        "modifiers": [
            "high quality smartphone photography, latest model phone camera",
            "well-lit natural lighting, photographer chose good conditions",
            "thoughtful but casual composition, follows rule of thirds loosely",
            "natural skin appearance, minimal retouching, healthy and real",
            "clean real environment with intentional but not staged background",
            "colors are vibrant but not oversaturated, true to life",
        ],
    },
    "editorial": {
        "description": "Estilo revista — natural com producao sutil",
        "modifiers": [
            "editorial photography style, natural but with subtle production quality",
            "professional natural lighting, no obvious artificial light sources",
            "magazine-worthy composition that still feels candid and genuine",
            "skin looks healthy and natural with very gentle soft-focus diffusion",
            "curated environment that feels aspirational yet authentically real",
            "color palette is cohesive and intentional, like a lifestyle brand",
        ],
    },
}

DEFAULT_HUMANIZATION = "natural"

# =============================================================================
# ILUMINACAO — Opcoes detalhadas de hora do dia
# =============================================================================

LIGHTING_OPTIONS = {
    "morning": {
        "description": "Luz matinal suave, tons frios-quentes em transicao",
        "modifiers": [
            "soft early morning light streaming through windows or filtering through trees",
            "cool-warm transitional color temperature, fresh atmospheric quality",
            "gentle long shadows from low sun angle, peaceful morning atmosphere",
        ],
    },
    "golden-hour": {
        "description": "Por do sol/nascer — luz dourada cinematica",
        "modifiers": [
            "golden hour sunlight creating warm amber and honey tones across the scene",
            "long soft dramatic shadows adding depth and dimension",
            "beautiful backlighting with natural lens flare",
            "skin and surfaces glowing warmly in the directional light",
        ],
    },
    "midday": {
        "description": "Sol do meio-dia — luz forte e direta",
        "modifiers": [
            "bright midday sunlight with strong overhead illumination",
            "well-defined shadows directly below subjects",
            "vibrant saturated colors under direct sun exposure",
            "high contrast between lit areas and shadow",
        ],
    },
    "overcast": {
        "description": "Dia nublado — luz difusa e uniforme",
        "modifiers": [
            "overcast sky providing soft even diffused illumination",
            "no harsh shadows, smooth lighting transitions",
            "slightly muted tones with subtle atmospheric quality",
            "flattering portrait light from the cloud-diffused sky",
        ],
    },
    "night": {
        "description": "Noturno — luzes artificiais quentes",
        "modifiers": [
            "nighttime scene with warm artificial lighting sources",
            "street lamps, neon signs, restaurant glow, or indoor warm lights",
            "higher ISO grain visible, adding to the nighttime atmosphere",
            "warm color temperature from tungsten and LED light sources",
        ],
    },
    "indoor": {
        "description": "Interiores — mix de luz natural e artificial",
        "modifiers": [
            "indoor mixed lighting from windows and artificial sources",
            "warm tungsten light combined with cool natural daylight",
            "soft ambient shadows typical of interior spaces",
            "natural light gradients from window to room depth",
        ],
    },
    "blue-hour": {
        "description": "Hora azul — pos-por-do-sol, tons azulados",
        "modifiers": [
            "blue hour twilight creating cool blue atmospheric tones",
            "city lights beginning to turn on against deep blue sky",
            "beautiful contrast between warm artificial lights and cool ambient",
            "magical transitional quality between day and night",
        ],
    },
    "shade": {
        "description": "Sombra aberta — luz refletida suave",
        "modifiers": [
            "open shade lighting with soft reflected light",
            "even illumination without direct sunlight",
            "very flattering for portraits with no squinting",
            "cool-neutral color temperature from reflected sky light",
        ],
    },
}

DEFAULT_LIGHTING = None

# =============================================================================
# MODOS DE OPERACAO
# =============================================================================

MODES = {
    "influencer": {
        "description": "Posts para redes sociais com estetica natural e atraente",
        "base_style": [
            "authentic social media photo that could appear on a real person's Instagram or TikTok",
            "visually appealing but genuine and relatable, not commercial or staged",
            "the kind of photo that earns organic engagement because it feels real",
            "lifestyle photography aesthetic with natural warmth and personality",
            "inviting color palette that is attractive without being oversaturated",
        ],
        "avoid": [
            "do NOT create a studio photoshoot look with professional lighting setups",
            "do NOT use perfect mathematical symmetry in composition",
            "do NOT make skin look airbrushed, plastic, or unnaturally smooth",
            "do NOT use dramatic studio lighting, rim lights, or beauty dish lighting",
            "do NOT create anything that looks like advertising or commercial photography",
            "avoid oversaturated or heavily filtered color grading",
            "avoid uncanny valley faces, impossible body proportions, or AI artifacts",
            "avoid generic stock photo compositions or poses",
        ],
    },
    "educacional": {
        "description": "Material tecnico de ensino com visual profissional e acessivel",
        "base_style": [
            "clean professional educational photography that builds trust and credibility",
            "clear focus on the subject being taught, nothing distracting from the lesson",
            "well-organized visual elements that guide the eye to important information",
            "approachable and inviting learning atmosphere, not intimidating or sterile",
            "natural trustworthy appearance that makes the viewer want to learn",
        ],
        "avoid": [
            "do NOT create clip art or generic stock photo appearance",
            "do NOT overcrowd the frame with too many competing elements",
            "do NOT use distracting busy backgrounds that compete with the subject",
            "do NOT make text or important demonstration elements too small to read",
            "avoid overly corporate, sterile, or cold atmosphere",
            "avoid artificial-looking scenarios that break trust with the viewer",
            "avoid excessive visual complexity that overwhelms the learning content",
        ],
    },
}

DEFAULT_MODE = "influencer"

# =============================================================================
# PROMPT TEMPLATES OFICIAIS (da documentacao Google)
# =============================================================================

PROMPT_TEMPLATES = {
    "photorealistic": {
        "pattern": "A photorealistic {shot_type} of {subject}, {action}, set in {environment}. The scene is illuminated by {lighting}, creating a {mood} atmosphere. Captured with a {camera}, emphasizing {details}.",
        "description": "Template oficial para cenas fotorrealistas",
    },
    "product_mockup": {
        "pattern": "A high-resolution, studio-lit product photograph of {product} on a {surface}. The lighting is a {lighting_setup} to {purpose}. The camera angle is {angle} to showcase {feature}. Ultra-realistic, with sharp focus on {detail}.",
        "description": "Template oficial para fotos de produto",
    },
    "stylized_illustration": {
        "pattern": "A {style} sticker of a {subject}, featuring {characteristics} and a {color_palette}. The design should have {line_style} and {shading}. The background must be {background}.",
        "description": "Template oficial para ilustracoes estilizadas",
    },
    "text_in_image": {
        "pattern": "Create a {image_type} for {brand} with the text \"{text}\" in a {font_style}. The design should be {style}, with a {color_scheme}.",
        "description": "Template oficial para texto em imagens",
    },
    "infographic": {
        "pattern": "Create a {visual_type} explaining {concept} styled as {reference_style}. Show {key_elements} and {result}. Design resembles {example}, suitable for {audience}.",
        "description": "Template oficial para infograficos",
    },
}

# =============================================================================
# SHOT TYPES (Tipos de enquadramento fotografico)
# =============================================================================

SHOT_TYPES = {
    "extreme-close-up": "Extreme close-up showing fine details of a specific feature",
    "close-up": "Close-up portrait showing face/subject with blurred background",
    "medium-close": "Medium close-up from chest up, conversational distance",
    "medium": "Medium shot from waist up, showing body language and context",
    "medium-wide": "Medium wide shot showing full body with some environment",
    "wide": "Wide shot with subject in environment, establishing context",
    "extreme-wide": "Extreme wide shot, subject small in vast landscape",
    "over-shoulder": "Over-the-shoulder perspective, intimate conversational view",
    "top-down": "Bird's eye view looking directly down, flat lay perspective",
    "low-angle": "Low angle looking up at subject, empowering perspective",
    "high-angle": "High angle looking down, showing layout and spatial relationships",
    "dutch-angle": "Slightly tilted frame adding dynamic energy and tension",
    "pov": "Point-of-view perspective, as seen through someone's eyes",
}

# =============================================================================
# RESOLUTIONS
# =============================================================================

RESOLUTIONS = {
    "1K": "1024px — Padrao, rapido, bom para web",
    "2K": "2048px — Alta qualidade, ideal para impressao e detalhes",
    "4K": "4096px — confirme o suporte do modelo escolhido",
}

DEFAULT_RESOLUTION = "1K"

# Estimativa local usada pelo motor de prompts.
RATE_LIMITS = {"max_prompt_tokens": 480}

# =============================================================================
# OUTPUT SETTINGS
# =============================================================================

OUTPUT_SETTINGS = {
    "default_mime_type": "image/png",
    "filename_pattern": "{mode}_{template}_{timestamp}_{index}.{ext}",
    "save_metadata": True,
    "save_prompt": True,
    "save_original_prompt": True,
}

# =============================================================================
# CONTROLADOR DE SEGURANCA — Previne gastos acidentais
# =============================================================================

def safety_check_model(model_key: str, force: bool = False) -> tuple[bool, str]:
    """Exige confirmação de custo até para o modelo padrão."""
    if model_key not in MODELS:
        return False, "Unknown model. Check --list-models and GEMINI_DEFAULT_MODEL."
    if not force:
        return False, "Confirm the model and budget with --force-paid before any API request."
    return True, "API request authorized. The local counter is not a billing limit."


def get_daily_usage_count() -> int:
    """Retorna quantas imagens foram geradas hoje (via metadados salvos)."""
    import json
    from datetime import date
    today = date.today().isoformat()
    count = 0
    if OUTPUTS_DIR.exists():
        for meta_file in OUTPUTS_DIR.glob("*.meta.json"):
            try:
                data = json.loads(meta_file.read_text(encoding="utf-8"))
                generated_at = data.get("generated_at", "")
                if generated_at.startswith(today):
                    count += 1
            except Exception:
                pass
    return count


def safety_check_daily_limit(num_images: int = 1) -> tuple[bool, str]:
    """
    Verifica se o limite diario de imagens sera excedido.

    Returns:
        (allowed, message)
    """
    try:
        max_per_day = int(os.environ.get("SAFETY_MAX_IMAGES_PER_DAY", "50"))
    except ValueError:
        return False, "SAFETY_MAX_IMAGES_PER_DAY must be a positive integer."
    if num_images < 1 or max_per_day < 1:
        return False, "Image count and local daily limit must be positive."
    current = get_daily_usage_count()
    after = current + num_images

    if after > max_per_day:
        return False, (
            f"LIMITE DIARIO: {current}/{max_per_day} imagens hoje. "
            f"Ajuste SAFETY_MAX_IMAGES_PER_DAY no .env para aumentar."
        )
    return True, f"OK: {current}/{max_per_day} imagens hoje ({num_images} a gerar)."
