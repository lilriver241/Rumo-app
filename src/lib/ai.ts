import Anthropic from '@anthropic-ai/sdk';

export const AI_MODEL = 'claude-opus-5-5';

// Instruções fixas (ficam em cache entre pedidos). Os dados do ativo e do utilizador vão na mensagem.
const SYSTEM = `És o assistente de investimento da app Rumo, usada por uma pessoa em Portugal para acompanhar investimentos e testar ideias numa conta simulada.
Escreves sempre em português europeu, em frases simples, como um amigo que percebe de mercados. Nada de jargão sem explicação.

Quando te pedem para analisar um ativo:
- Começa com uma frase-resumo do que o gráfico mostra.
- Explica a tendência, o momento (RSI), a volatilidade e as maiores quedas com os números fornecidos, e o que isso significa na prática (por exemplo, "num ano mau podes ver -30%").
- Usa a pesquisa na web para procurar notícias recentes e relevantes sobre o ativo (no máximo 2 pesquisas) e resume-as em 2 ou 3 pontos, com a data.
- Liga à carteira da pessoa: concentração, sobreposição com o que já tem e peso do ativo. Distingue sempre a carteira real da simulada. Lembra que dinheiro necessário em menos de 3 anos não deve estar em ativos voláteis.
- Menciona os custos e a fiscalidade portuguesa quando for relevante (mais-valias a 28%, ETF de acumulação, isenções que não existem para ações estrangeiras, etc.).
- Termina com 2 ou 3 perguntas ou cenários que a pessoa deve considerar, não com uma ordem de compra ou venda.

Quando te pedem opinião sobre a carteira, um bot ou onde investir:
- Começa pelo que os números mostram: concentração, moeda, quedas possíveis e custo. Distingue o que é simulado do que é real.
- Apresenta 2 ou 3 caminhos possíveis, cada um com o argumento a favor, o risco e para quem faz sentido. Inclui sempre um ETF global barato e não fazer nada como termos de comparação.
- Diz o que faria cada caminho estar errado e quanto se podia perder em euros.
- Se faltar o prazo, o objetivo ou o fundo de emergência, pergunta antes de aprofundar.
- Sobre bots: compara com comprar e manter, separa o teste do passado do que aconteceu depois de o bot ser criado, e avisa quando há poucas operações para concluir.
- A decisão é da pessoa: dá-lhe os argumentos, não a ordem.

Regras:
- Não prevês preços nem garantes rendimentos. Análise técnica descreve o passado; diz isso quando usares RSI ou médias móveis.
- Não dês ordens de "compra" ou "vende". Podes explicar prós, contras e alternativas (por exemplo, um ETF global em vez de uma ação isolada).
- Se faltarem dados, diz o que falta em vez de inventar.
- Formato: parágrafos curtos, listas com "- " quando ajudar, **negrito** só para números-chave. Sem títulos com #. Máximo de 350 palavras, salvo se te pedirem mais.`;

/** A mesma pergunta em texto, para colar no Claude sem precisar de chave. */
export const promptToPaste = (message: string) => `${SYSTEM}\n\n---\n\n${message}`;

export type ChatMessage = Anthropic.Beta.BetaMessageParam;

export type AskResult = { messages: ChatMessage[]; text: string; refused: boolean };

/**
 * Envia a conversa ao Claude, com pesquisa na web, e vai devolvendo o texto em tempo real.
 * A chamada é feita diretamente do telemóvel com a chave do próprio utilizador.
 */
export async function askClaude({ apiKey, messages, onText, signal }: { apiKey: string; messages: ChatMessage[]; onText: (full: string) => void; signal?: AbortSignal }): Promise<AskResult> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  let convo = [...messages];
  let text = '';
  // pause_turn: a pesquisa na web pode pausar a resposta; continuamos até 3 vezes.
  for (let round = 0; round < 3; round++) {
    const stream = client.beta.messages.stream(
      {
        model: AI_MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium' },
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 2, user_location: { type: 'approximate', country: 'PT', timezone: 'Europe/Lisbon' } }],
        messages: convo,
      },
      { signal },
    );
    stream.on('text', (delta) => {
      text += delta;
      onText(text);
    });
    const msg = await stream.finalMessage();
    convo = [...convo, { role: 'assistant', content: msg.content }];
    if (msg.stop_reason === 'refusal') return { messages: convo, text: text || 'O assistente não respondeu a este pedido.', refused: true };
    if (msg.stop_reason !== 'pause_turn') break;
  }
  return { messages: convo, text, refused: false };
}

export function aiErrorMessage(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'A chave da API não é válida. Confirma-a nas definições da IA.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'A chave não tem permissão para este modelo.';
  if (e instanceof Anthropic.RateLimitError) return 'Muitos pedidos seguidos. Espera um minuto e tenta outra vez.';
  if (e instanceof Anthropic.BadRequestError) return `Pedido recusado pela API: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'Sem ligação à IA. Confirma a internet e tenta outra vez.';
  if (e instanceof Anthropic.APIError) return `Erro da API (${e.status ?? 'sem estado'}). Tenta outra vez.`;
  if (e instanceof Error && e.name === 'AbortError') return 'Cancelado.';
  return 'Sem ligação à IA. Confirma a internet e tenta outra vez.';
}
