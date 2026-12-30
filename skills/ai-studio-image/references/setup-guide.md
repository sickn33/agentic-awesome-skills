# AI Studio Image — Guia de Setup Completo

## 1. Obter API Key

1. Acesse https://aistudio.google.com/apikey
2. Clique em "Create API Key"
3. Selecione ou crie um projeto Google Cloud
4. Copie a key gerada

## 2. Configurar API Key

Use `GEMINI_API_KEY` no ambiente do processo ou um arquivo `.env` local protegido e excluído do Git. A variável de ambiente tem prioridade. Nunca cole a chave no chat ou no histórico do terminal. A CLI usa apenas a chave do projeto selecionado.

## 3. Instalar Dependencias

Após revisar as dependências e autorizar o download, use um ambiente virtual com Python 3.11 ou superior.

```bash
python -m pip install -r "<skill-root>/scripts/requirements.txt"
```

## 4. Teste Rapido

```bash
# Verificações locais sem enviar o prompt
python "<skill-root>/scripts/generate.py" --list-models
python "<skill-root>/scripts/generate.py" --analyze --prompt "produto na mesa" --json

# Somente após aprovar o envio e o custo de uma imagem
python "<skill-root>/scripts/generate.py" --prompt "produto na mesa" \
  --format square --model gemini-3.1-flash-image --force-paid
```

## 5. Modelos configurados

| Opção `--model` | ID enviado à API | Resoluções da CLI | Referências na CLI |
|---|---|---|---|
| `gemini-3.1-flash-image` (padrão) | `gemini-3.1-flash-image` | 1K, 2K, 4K | Não |
| `gemini-flash-image` | `gemini-2.5-flash-image` | 1K | Não |
| `gemini-pro-image` | `gemini-3-pro-image` | 1K, 2K, 4K | Até 14 |

A variável de ambiente `GEMINI_DEFAULT_MODEL` recebe uma das opções acima. `--model` tem prioridade. A listagem é local e não verifica permissões na conta. Não há troca automática de modelo ou chave.

## 6. Formatos (Aspect Ratios)

| Nome | Ratio | Uso |
|------|-------|-----|
| square | 1:1 | Feed Instagram/Facebook |
| portrait-45 | 4:5 | Instagram portrait (melhor!) |
| portrait-34 | 3:4 | Pinterest, cards |
| portrait-23 | 2:3 | Posters, prints |
| widescreen | 16:9 | YouTube, banners |
| ultrawide | 21:9 | Cinematico |
| stories | 9:16 | Stories, Reels, TikTok |
| landscape-43 | 4:3 | Apresentacoes |
| landscape-32 | 3:2 | Fotografia 35mm |
| landscape-54 | 5:4 | Quase-quadrado |

## 7. Niveis de Humanizacao

| Nivel | Descricao | Quando Usar |
|-------|-----------|-------------|
| ultra | Parece celular amador | Conteudo muito casual, BTS |
| natural | Celular moderno, equilibrado | **Padrao — maioria dos casos** |
| polished | Natural mas caprichado | Conteudo profissional |
| editorial | Estilo revista | Branding, editorial |

## 8. Troubleshooting

| Erro | Causa | Solucao |
|------|-------|---------|
| API key not found | Sem key configurada | Crie .env ou set variavel |
| 403 Forbidden | Key sem permissao | Verifique permissoes no Google Cloud |
| 429 Rate Limited | Muitas requisicoes | Aguarde o prazo indicado; nao alterne credenciais para contornar quota |
| Image blocked | Bloqueio de segurança | Pare e informe o bloqueio. |
| Model not found | Modelo indisponível | Confira o ID, o acesso e `GEMINI_DEFAULT_MODEL`. Confirme uma alternativa antes de usá-la. |
| Empty response | Nenhuma imagem entregue | Confira o estado da solicitação e a cobrança antes de repetir. |

## Limites do snapshot e autorizacao

Confirme a [disponibilidade do modelo](https://ai.google.dev/gemini-api/docs/deprecations), o [preço](https://ai.google.dev/gemini-api/docs/pricing) e o orçamento antes de usar `--force-paid`. Essa opção autoriza uma solicitação e não fixa o preço. O contador diário local é aproximado. Ele não cobre falhas, outros diretórios ou operações simultâneas.

Nao envie imagens pessoais, prompts confidenciais ou referencias sem autorizacao para processamento externo. Prompts e metadados sao gravados localmente: proteja a pasta de saida. Resultados sao sinteticos; realismo nao garante fidelidade, texto correto ou proveniencia fotografica. Multi-turn, thinking e grounding descritos nao sao implementados pela CLI. Nao publique automaticamente. Use um ambiente virtual e caminhos reais no lugar de <skill-root>; proteja e exclua .env do Git. Evite humanizar o prompt duas vezes: generate.py ja aplica o motor.
