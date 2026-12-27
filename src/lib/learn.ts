// Conteúdos da secção "Aprender". Textos curtos, em português de Portugal, com as regras de 2026.
// Formato do corpo: parágrafos separados por linha em branco, listas com "- ", **negrito**.

export type Article = {
  id: string;
  category: 'Começar' | 'Investir' | 'Impostos';
  title: string;
  summary: string;
  minutes: number;
  body: string;
  /** Atalho para a ferramenta da app que põe o artigo em prática. */
  action?: { label: string; href: '/mercados' | '/' };
  questions: string[];
  updated: string;
};

export const CATEGORIES: Article['category'][] = ['Começar', 'Investir', 'Impostos'];

export const ARTICLES: Article[] = [
  {
    id: 'fundo-emergencia',
    category: 'Começar',
    title: 'Primeiro o fundo de emergência',
    summary: 'Antes de investir, guarda 3 a 6 meses de despesas num sítio seguro e sempre disponível.',
    minutes: 2,
    body: `O fundo de emergência é o dinheiro que te deixa dormir descansado quando o carro avaria, ficas sem emprego ou aparece uma despesa de saúde.

A regra mais usada é guardar **3 a 6 meses de despesas fixas**. Se o teu rendimento é variável, ou se és a única fonte de rendimento da casa, aponta para os 6 meses.

Onde guardar:
- Numa conta poupança ou depósito que possas mobilizar a qualquer momento, mesmo perdendo parte dos juros.
- Nunca em ações, ETF ou cripto: o mercado pode estar a cair exatamente quando precisas do dinheiro.

Os depósitos estão protegidos pelo **Fundo de Garantia de Depósitos até 100 000 € por pessoa e por banco**.

Só depois de teres este colchão faz sentido investir com horizonte longo.`,
    questions: ['Quanto devo ter no fundo de emergência com os meus números?', 'Posso usar o fundo de emergência para a entrada da casa?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'juros-compostos',
    category: 'Começar',
    title: 'Juros compostos em dois minutos',
    summary: 'Porque é que começar cedo vale mais do que poupar muito mais tarde.',
    minutes: 2,
    body: `Juros compostos são juros sobre juros. O que ganhas num ano passa a render no ano seguinte.

Um exemplo com 200 € por mês a 5% ao ano (antes de impostos e custos):
- Ao fim de 10 anos tens cerca de **31 000 €**, dos quais 24 000 € são teus.
- Ao fim de 30 anos tens cerca de **166 000 €**, dos quais só 72 000 € são teus.

O tempo faz mais trabalho do que o valor mensal. Por isso, começar hoje com pouco costuma ganhar a começar daqui a 10 anos com muito.

O mesmo efeito funciona contra ti nas dívidas: um cartão de crédito a 15% cresce depressa. Pagar dívidas caras é, muitas vezes, o melhor "investimento" que podes fazer.`,
    questions: ['Quanto teria daqui a 20 anos se investisse o que poupo por mês?', 'Que rentabilidade é realista esperar?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'etf',
    category: 'Investir',
    title: 'ETF: o mundo inteiro numa só compra',
    summary: 'O que são, acumulação ou distribuição, custos e porque a diversificação importa.',
    minutes: 3,
    body: `Um ETF é um fundo que se compra na bolsa como uma ação e que copia um índice. Com um ETF global, como o VWCE ou o IWDA, ficas com pedaços de milhares de empresas de vários países.

**Porque é que tanta gente começa por aqui**
- Diversificação: uma empresa pode falir, o mundo inteiro é muito mais difícil.
- Custos baixos: a comissão anual (TER) costuma ficar entre 0,1% e 0,3%.
- Não precisas de escolher vencedores.

**Acumulação ou distribuição**
- Acumulação (Acc): os dividendos são reinvestidos dentro do ETF. Só pagas imposto quando vendes.
- Distribuição (Dist): recebes os dividendos e pagas imposto sobre eles todos os anos.
Para quem está a construir património, a acumulação costuma ser mais eficiente.

**O que não te protege**
Um ETF não está coberto pelo Fundo de Garantia de Depósitos. O risco é o do mercado: num ano mau, um ETF global pode cair 20% a 30%. O Sistema de Indemnização aos Investidores (até 25 000 €) só cobre falhas da corretora, não as quedas da bolsa.`,
    action: { label: 'Ver ETF nos mercados', href: '/mercados' },
    questions: ['VWCE ou IWDA, qual é a diferença?', 'Quanto posso perder num ETF global num ano mau?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'covariancia',
    category: 'Investir',
    title: 'Porque juntar ativos baixa o risco',
    summary: 'Covariância, correlação e beta: como os ativos se mexem juntos e o que isso faz à tua carteira.',
    minutes: 3,
    body: `**Volatilidade: quanto um ativo oscila**
Mede o quanto o preço costuma afastar-se da sua média. Uma volatilidade de 30% quer dizer que, num ano normal, subir ou descer 30% não é nada de especial.

**Covariância: se dois ativos se mexem juntos**
Para cada semana, vê-se se os dois estiveram acima ou abaixo do seu retorno médio e multiplicam-se os desvios. Se costumam estar do mesmo lado, a covariância é positiva. Se um sobe quando o outro desce, é negativa. Se não há relação, anda perto de zero.

**Correlação: a mesma ideia, numa escala de −1 a +1**
A covariância cresce com a volatilidade, por isso é difícil comparar pares diferentes. A correlação divide-a pela volatilidade de cada um:
- +1: sobem e descem sempre juntos.
- 0: cada um para seu lado.
- −1: sempre em sentidos opostos.

**O que isto faz à carteira**
Metade em cada um de dois ativos que oscilam 30% por ano:
- Correlação +1: a carteira oscila **30%**. Não ganhas nada em misturar.
- Correlação 0,5: cerca de **26%**.
- Correlação 0: cerca de **21%**.
- Correlação −1: **0%**, as oscilações anulam-se (quase nunca acontece).
O ganho esperado é a média dos dois, mas o risco fica abaixo da média. É isto a diversificação.

**Beta: quanto mexes quando o mercado mexe**
O beta compara um ativo com o mercado (na app, o ETF mundial VWCE). Beta 1,4 quer dizer que, em média, quando o mundo sobe ou desce 1%, esse ativo mexe 1,4%. Beta abaixo de 1 é mais calmo do que o mercado.

**Cuidados**
- Os números vêm do passado. Nas crises, as correlações costumam subir: muita coisa cai ao mesmo tempo.
- Duas ações tecnológicas americanas, ou um ETF do S&P 500 e outro mundial, mexem-se quase sempre juntos. Ter mais nomes não é o mesmo que estar diversificado.

Na Carteira, o cartão "Como a carteira oscila" faz estas contas com o que tens, com retornos semanais em euros.`,
    action: { label: 'Ver a minha carteira', href: '/' },
    questions: ['Os meus ativos estão bem diversificados?', 'O que juntaria à minha carteira para baixar a correlação?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'investir-todos-os-meses',
    category: 'Investir',
    title: 'Investir todos os meses, sem adivinhar',
    summary: 'Porque é que um valor fixo mensal vence a tentação de esperar pelo momento certo.',
    minutes: 2,
    body: `Ninguém acerta sempre no melhor momento para entrar na bolsa. Investir um valor fixo todos os meses (em inglês, DCA) resolve isso: compras mais unidades quando está barato e menos quando está caro.

Como pôr em prática:
- Escolhe um valor que possas deixar investido muitos anos, **depois** de teres um fundo de emergência.
- Automatiza a compra para o dia a seguir ao salário.
- Não pares quando o mercado cai. É aí que o método mais ajuda.
- Olha para a carteira poucas vezes por ano.

Atenção às comissões: em algumas corretoras, comprar pouco de cada vez sai caro. Confirma o custo por ordem.`,
    questions: ['Quanto posso investir por mês sem atrasar a casa?', 'E se o mercado cair logo a seguir a eu começar?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'ler-graficos',
    category: 'Investir',
    title: 'Ler um gráfico: velas, médias e RSI',
    summary: 'O que mostram os gráficos da aba Mercados e, sobretudo, o que não mostram.',
    minutes: 3,
    body: `**Velas**
Cada vela é um dia (ou uma semana). O corpo vai da abertura ao fecho: verde se fechou acima da abertura, vermelho se fechou abaixo. Os traços mostram o máximo e o mínimo.

**Médias móveis**
São o preço médio dos últimos 50 e 200 dias. Quando o preço está acima das duas e a de 50 está acima da de 200, diz-se que a tendência é de subida.

**RSI**
Vai de 0 a 100 e mede a força das subidas e descidas recentes. Acima de 70 o movimento está esticado; abaixo de 30 houve muitas vendas.

**Volatilidade e maior queda**
Dizem-te o que podes esperar num ano mau. São os números mais úteis para decidir se um ativo serve para ti.

O que os gráficos não fazem: prever o futuro. Descrevem o que já aconteceu. Para quem investe a 10 ou 20 anos, o custo, a diversificação e a disciplina pesam muito mais do que o RSI de hoje.`,
    action: { label: 'Abrir os mercados', href: '/mercados' },
    questions: ['Explica-me o RSI com um exemplo', 'A análise técnica funciona para quem investe a longo prazo?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'impostos-investimentos',
    category: 'Impostos',
    title: 'Impostos sobre investimentos em Portugal',
    summary: 'Juros, dividendos, mais-valias e cripto: quanto pagas e quando.',
    minutes: 3,
    body: `**Taxa geral: 28%**
Juros de depósitos, dividendos e mais-valias (o ganho quando vendes) pagam 28%. Nos depósitos e nos dividendos de bancos portugueses o imposto é retido logo.

**Englobamento**
Podes optar por juntar estes rendimentos ao IRS e pagar à tua taxa de escalão. Só compensa se a tua taxa média for inferior a 28%. Se optares, tens de englobar todos os rendimentos do mesmo tipo. Para rendimentos muito altos, os ganhos com títulos detidos menos de 1 ano podem ter englobamento obrigatório.

**Perdas**
Se venderes com perda, podes abater a mais-valias dos 5 anos seguintes, desde que optes pelo englobamento.

**ETF de acumulação**
Não distribuem dividendos, por isso só pagas imposto quando vendes. Adiar o imposto deixa mais dinheiro a render.

**Cripto**
Mais-valias de cripto detidas **pelo menos 365 dias** estão isentas. Abaixo disso pagam 28%.

**Corretoras estrangeiras**
Tens de declarar tu os rendimentos no anexo J do IRS. Guarda os extratos anuais.`,
    questions: ['Compensa-me englobar os rendimentos de capitais?', 'Como declaro um ETF comprado numa corretora estrangeira?'],
    updated: 'dezembro de 2026',
  },
];

export type Podcast = { name: string; who: string; about: string };

export const PODCASTS: Podcast[] = [
  { name: 'Contas-Poupança', who: 'Pedro Andersson', about: 'Dicas práticas para poupar e organizar as contas.' },
  { name: 'MoneyBar', who: 'Bárbara Barroso', about: 'Finanças e investimento explicados de forma simples.' },
  { name: 'O Investidor Inteligente', who: 'Casa de Investimentos', about: 'Investir a longo prazo em boas empresas.' },
  { name: 'FIRE Talks Portugal', who: 'Luís Lobo Jordão', about: 'Independência financeira e reforma antecipada em Portugal.' },
  { name: 'Para Bom Entendedor', who: 'CMVM', about: 'O regulador explica o mercado de capitais a quem investe.' },
  { name: 'Money Money Money', who: 'Expresso', about: 'Atualidade económica e o impacto no teu bolso.' },
  { name: 'Camaradas Investidores', who: 'Borja on Stocks', about: 'Bolsa em conversa entre um investidor e um principiante.' },
];

export const spotifySearch = (name: string) => `https://open.spotify.com/search/${encodeURIComponent(name)}/podcasts`;
