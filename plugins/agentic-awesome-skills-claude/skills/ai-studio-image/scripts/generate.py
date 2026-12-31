"""Gera uma imagem pela API Gemini após a confirmação de custo."""

import argparse
import base64
import json
import re
import sys
import time
import uuid
from contextlib import ExitStack
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from config import (
    MODELS,
    DEFAULT_MODEL,
    DEFAULT_FORMAT,
    DEFAULT_HUMANIZATION,
    DEFAULT_MODE,
    DEFAULT_RESOLUTION,
    RESOLUTIONS,
    IMAGE_FORMATS,
    FORMAT_ALIASES,
    OUTPUTS_DIR,
    OUTPUT_SETTINGS,
    get_api_key,
    safety_check_model,
    safety_check_daily_limit,
)
from prompt_engine import humanize_prompt, analyze_prompt, resolve_format


def _check_dependencies():
    """Verifica dependencias necessarias."""
    try:
        import google.genai  # noqa: F401
    except ImportError:
        print("=" * 60)
        print("  DEPENDENCIA FALTANDO: google-genai")
        print("=" * 60)
        print()
        print("  Revise os requisitos e autorize a instalação em um ambiente Python 3.11+ isolado:")
        scripts_dir = Path(__file__).parent
        print(f'    python -m pip install -r "{scripts_dir / "requirements.txt"}"')
        print()
        sys.exit(1)


def _get_client(api_key: str):
    """Uma tentativa por autorização, mesmo se o provedor retornar erro."""
    from google import genai
    from google.genai import types
    options = types.HttpOptions(retry_options=types.HttpRetryOptions(attempts=1))
    return genai.Client(api_key=api_key, http_options=options)


def _generate_with_gemini(
    prompt: str,
    model_id: str,
    aspect_ratio: str,
    api_key: str,
    resolution: str = "1K",
    reference_images: list[Path] | None = None,
) -> list[dict]:
    """Gera imagens usando Gemini (generateContent com modalidade IMAGE)."""
    from google.genai import types
    from PIL import Image

    # Gemini 2.5 Flash Image usa o tamanho nativo e não aceita image_size.
    image_config = types.ImageConfig(aspect_ratio=aspect_ratio)
    if model_id != "gemini-2.5-flash-image":
        image_config.image_size = resolution
    config = types.GenerateContentConfig(
        response_modalities=["TEXT", "IMAGE"],
        image_config=image_config,
    )
    with ExitStack() as stack:
        contents = [stack.enter_context(Image.open(path)) for path in reference_images or []]
        contents.append(prompt)
        client = stack.enter_context(_get_client(api_key))
        response = client.models.generate_content(
            model=model_id,
            contents=contents,
            config=config,
        )

    results = []
    if response.candidates:
        for candidate in response.candidates:
            if candidate.content and candidate.content.parts:
                for part in candidate.content.parts:
                    if part.thought:
                        continue
                    if part.inline_data and part.inline_data.data:
                        if part.inline_data.mime_type not in {"image/png", "image/jpeg"}:
                            continue
                        img_bytes = part.inline_data.data
                        if isinstance(img_bytes, str):
                            img_bytes = base64.b64decode(img_bytes)
                        results.append({
                            "image_bytes": img_bytes,
                            "mime_type": part.inline_data.mime_type or "image/png",
                        })

    return results


# =============================================================================
# SALVAR IMAGEM + METADADOS
# =============================================================================

def save_image(
    image_data: dict,
    output_dir: Path,
    mode: str,
    template: str,
    index: int,
    metadata: dict,
) -> Path:
    """Salva imagem e metadados no disco."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    mime = image_data.get("mime_type", "image/png")
    ext = "png" if "png" in mime else "jpg"

    # Nome descritivo
    template_clean = re.sub(r"[^A-Za-z0-9_-]", "-", template)[:20] or "custom"
    mode = re.sub(r"[^A-Za-z0-9_-]", "-", mode)[:20] or "image"
    filename = f"{mode}_{template_clean}_{timestamp}_{uuid.uuid4().hex}_{index}.{ext}"
    filepath = output_dir / filename

    # Salvar imagem
    with filepath.open("xb") as image_file:
        image_file.write(image_data["image_bytes"])

    # Salvar metadados
    if OUTPUT_SETTINGS["save_metadata"]:
        meta_path = output_dir / f"{filename}.meta.json"
        with meta_path.open("x", encoding="utf-8") as stream:
            json.dump(metadata, stream, indent=2, ensure_ascii=False, default=str)

    return filepath


# =============================================================================
# FUNCAO PRINCIPAL
# =============================================================================

def generate(
    prompt: str,
    mode: str = DEFAULT_MODE,
    format_name: str = DEFAULT_FORMAT,
    humanization: str = DEFAULT_HUMANIZATION,
    lighting: str | None = None,
    model_name: str = DEFAULT_MODEL,
    num_images: int = 1,
    template: str = "custom",
    template_context: str | None = None,
    output_dir: Path | None = None,
    skip_humanization: bool = False,
    resolution: str = DEFAULT_RESOLUTION,
    reference_images: list[Path] | None = None,
    shot_type: str | None = None,
    force_paid: bool = False,
) -> list[Path]:
    """Valida a configuração antes de enviar o prompt e as referências."""
    # 0. Confirmar modelo, custo e limite local.
    allowed, msg = safety_check_model(model_name, force=force_paid)
    if not allowed:
        raise SystemExit(f"[SAFETY] {msg}")
    print(f"[SAFETY] {msg}")

    allowed, msg = safety_check_daily_limit(num_images)
    if not allowed:
        raise SystemExit(f"[SAFETY] {msg}")
    print(f"[SAFETY] {msg}")

    model_config = MODELS[model_name]
    if num_images != 1:
        raise ValueError("This CLI supports one image per request")
    if resolution not in model_config["resolutions"]:
        raise ValueError("Unsupported resolution for selected model")
    if reference_images and len(reference_images) > model_config.get("max_reference_total", 0):
        raise ValueError("Unsupported reference image count for selected model")
    if reference_images and any(not Path(p).is_file() for p in reference_images):
        raise ValueError("A reference image is missing")

    # 1. Usar apenas a chave do projeto selecionado.
    api_key = get_api_key()
    if not api_key:
        raise SystemExit("Configure GEMINI_API_KEY for the approved project.")

    # 2. Resolver formato (suporta aliases)
    format_name = resolve_format(format_name)
    if format_name not in IMAGE_FORMATS:
        raise ValueError("Unsupported image format")

    # 3. Humanizar prompt
    if skip_humanization:
        final_prompt = prompt
    else:
        final_prompt = humanize_prompt(
            user_prompt=prompt,
            mode=mode,
            humanization=humanization,
            lighting=lighting,
            template_context=template_context,
            shot_type=shot_type,
            resolution=resolution,
        )

    # 4. Configuracoes do formato
    format_config = IMAGE_FORMATS[format_name]
    aspect_ratio = format_config["aspect_ratio"]

    if output_dir is None:
        output_dir = OUTPUTS_DIR
    output_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("  AI STUDIO IMAGE — Gerando Imagem Humanizada")
    print("=" * 60)
    print(f"  Modelo:         {model_config['id']}")
    print(f"  Modo:           {mode}")
    print(f"  Formato:        {format_name} ({aspect_ratio})")
    print(f"  Humanizacao:    {humanization}")
    print(f"  Resolucao:      {resolution}")
    print(f"  Imagens:        {num_images}")
    if lighting:
        print(f"  Iluminacao:     {lighting}")
    if reference_images:
        print(f"  Referencias:    {len(reference_images)} imagem(ns)")
    print(f"  Output:         {output_dir}")
    print("=" * 60)
    print()

    # 5. Uma falha pode ocorrer depois da cobrança. Não repetir automaticamente.
    _check_dependencies()
    start_time = time.time()
    try:
        images = _generate_with_gemini(
            prompt=final_prompt,
            model_id=model_config["id"],
            aspect_ratio=aspect_ratio,
            api_key=api_key,
            resolution=resolution,
            reference_images=reference_images,
        )
    except Exception as exc:
        # Não registrar a resposta bruta do provedor, prompts ou credenciais.
        raise SystemExit(
            f"Falha na geração ({type(exc).__name__}). Confira o uso e o acesso ao modelo antes de repetir."
        ) from None
    elapsed = time.time() - start_time

    if len(images) != 1:
        raise SystemExit("Esperada uma imagem válida. Verifique a resposta e a cobrança antes de repetir.")

    # 6. Salvar imagens e metadados
    metadata = {
        "original_prompt": prompt,
        "humanized_prompt": final_prompt,
        "mode": mode,
        "format": format_name,
        "aspect_ratio": aspect_ratio,
        "humanization": humanization,
        "lighting": lighting,
        "shot_type": shot_type,
        "model": model_config["id"],
        "model_name": model_name,
        "model_type": "gemini",
        "resolution": resolution,
        "template": template,
        "num_images_requested": num_images,
        "num_images_generated": len(images),
        "generation_time_seconds": round(elapsed, 2),
        "generated_at": datetime.now().isoformat(),
        "reference_images": [str(p) for p in (reference_images or [])],
    }

    saved_paths = []
    for idx, img_data in enumerate(images):
        filepath = save_image(
            image_data=img_data,
            output_dir=output_dir,
            mode=mode,
            template=template,
            index=idx,
            metadata=metadata,
        )
        saved_paths.append(filepath)
        print(f"  Salvo: {filepath}")

    print(f"\n  {len(saved_paths)} imagem(ns) gerada(s) em {elapsed:.1f}s")

    # Salvar prompt humanizado para referencia
    if OUTPUT_SETTINGS["save_prompt"]:
        prompt_file = saved_paths[0].with_suffix(".prompt.txt")
        content = f"ORIGINAL:\n{prompt}\n\nHUMANIZED:\n{final_prompt}"
        with prompt_file.open("x", encoding="utf-8") as stream:
            stream.write(content)

    return saved_paths


# =============================================================================
# CLI
# =============================================================================

def main():
    parser = argparse.ArgumentParser(
        description="Gerar imagens humanizadas via Google AI Studio",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Exemplos locais:
  python generate.py --list-models
  python generate.py --analyze --prompt "produto na mesa"

Somente após confirmar o modelo e o orçamento:
  python generate.py --prompt "produto na mesa" --model gemini-pro-image --resolution 2K --force-paid
  python generate.py --template cafe-lifestyle --format square --model gemini-3.1-flash-image --force-paid
        """,
    )

    # Prompt ou Template
    parser.add_argument("--prompt", help="Descricao da imagem desejada")
    parser.add_argument("--template", help="Nome do template pre-configurado")
    parser.add_argument("--custom", help="Personalizacao sobre o template")

    # Configuracoes principais
    parser.add_argument("--mode", default=DEFAULT_MODE,
                       choices=["influencer", "educacional"])
    parser.add_argument("--format", default=DEFAULT_FORMAT,
                       help="Formato (square, portrait, landscape, stories, widescreen, ultrawide, "
                            "ou aspect ratio como 4:5, 16:9, etc)")
    parser.add_argument("--humanization", default=DEFAULT_HUMANIZATION,
                       choices=["ultra", "natural", "polished", "editorial"])
    parser.add_argument("--lighting",
                       choices=["morning", "golden-hour", "midday", "overcast",
                               "night", "indoor", "blue-hour", "shade"])
    parser.add_argument("--shot-type",
                       help="Tipo de enquadramento (close-up, medium, wide, etc)")

    # Modelo e qualidade
    parser.add_argument("--model", default=DEFAULT_MODEL,
                       choices=list(MODELS.keys()),
                       help=f"Modelo (default: {DEFAULT_MODEL})")
    parser.add_argument("--resolution", default=DEFAULT_RESOLUTION,
                       choices=list(RESOLUTIONS))
    parser.add_argument("--variations", type=int, default=1, choices=[1],
                       help="Uma imagem por solicitação autorizada")

    # Avancado
    parser.add_argument("--reference-images", nargs="+", type=Path,
                       help="Imagens de referencia (apenas Gemini Pro Image)")
    parser.add_argument("--skip-humanization", action="store_true",
                       help="Enviar prompt diretamente sem humanizacao")
    parser.add_argument("--force-paid", action="store_true",
                       help="Confirma o orçamento para uma solicitação de geração.")

    # Output
    parser.add_argument("--output", type=Path, help="Diretorio de saida customizado")

    # Utilidades
    parser.add_argument("--analyze", action="store_true",
                       help="Apenas analisa o prompt e sugere configuracoes")
    parser.add_argument("--list-models", action="store_true",
                       help="Lista os modelos configurados localmente, sem acessar a API")
    parser.add_argument("--list-formats", action="store_true",
                       help="Lista todos os formatos disponiveis")
    parser.add_argument("--json", action="store_true")

    args = parser.parse_args()

    # Listar modelos
    if args.list_models:
        print("\nModelos configurados localmente (verifique acesso e custo):\n")
        for name, cfg in MODELS.items():
            print(f"  {name:25s} {cfg['description']}")
            print(f"  {'':25s} ID: {cfg['id']}")
            print(f"  {'':25s} Resoluções: {', '.join(cfg['resolutions'])}")
            print()
        return

    # Listar formatos
    if args.list_formats:
        print("\nFormatos disponiveis:\n")
        for name, cfg in IMAGE_FORMATS.items():
            print(f"  {name:20s} {cfg['aspect_ratio']:8s} {cfg['description']}")
        print("\nAliases aceitos:\n")
        for alias, target in sorted(FORMAT_ALIASES.items()):
            if alias != target:
                print(f"  {alias:25s} -> {target}")
        return

    # Modo analise
    if args.analyze:
        if not args.prompt:
            print("ERRO: --prompt obrigatorio com --analyze")
            sys.exit(1)
        analysis = analyze_prompt(args.prompt)
        if args.json:
            print(json.dumps(analysis, indent=2, ensure_ascii=False))
        else:
            print("\nAnalise do prompt:\n")
            for k, v in analysis.items():
                if k != "analysis":
                    print(f"  {k:20s} {v or 'auto'}")
        return

    # Template ou prompt
    template_context = None
    if args.template:
        from templates import get_template
        tmpl = get_template(args.template)
        if not tmpl:
            print(f"ERRO: Template '{args.template}' nao encontrado")
            print("Use: python templates.py --list")
            sys.exit(1)

        prompt = tmpl["prompt"]
        if args.custom:
            prompt = f"{prompt}. Additional specific details: {args.custom}"
        template_context = tmpl.get("context", "")

        if args.mode == DEFAULT_MODE and "mode" in tmpl:
            args.mode = tmpl["mode"]
        if args.format == DEFAULT_FORMAT and "suggested_format" in tmpl:
            args.format = tmpl["suggested_format"]
        if not args.lighting and "suggested_lighting" in tmpl:
            args.lighting = tmpl["suggested_lighting"]
        if args.humanization == DEFAULT_HUMANIZATION and "suggested_humanization" in tmpl:
            args.humanization = tmpl["suggested_humanization"]
    elif args.prompt:
        prompt = args.prompt
    else:
        print("ERRO: Forneca --prompt ou --template")
        print("Use --help para ver todas as opcoes")
        sys.exit(1)

    if args.model not in MODELS:
        parser.error("Modelo desconhecido. Verifique GEMINI_DEFAULT_MODEL ou use --model.")

    # Gerar
    paths = generate(
        prompt=prompt,
        mode=args.mode,
        format_name=args.format,
        humanization=args.humanization,
        lighting=args.lighting,
        model_name=args.model,
        num_images=args.variations,
        template=args.template or "custom",
        template_context=template_context,
        output_dir=args.output,
        skip_humanization=args.skip_humanization,
        resolution=args.resolution,
        reference_images=args.reference_images,
        shot_type=args.shot_type,
        force_paid=args.force_paid,
    )

    if args.json and paths:
        result = {
            "generated": [str(p) for p in paths],
            "count": len(paths),
            "output_dir": str(paths[0].parent) if paths else None,
        }
        print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
