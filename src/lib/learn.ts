// Conteúdos da secção "Aprender". Textos curtos, em português de Portugal, com as regras de 2026.
// Formato do corpo: parágrafos separados por linha em branco, listas com "- ", **negrito**.

export type Article = {
  id: string;
  category: 'Começar' | 'Poupar' | 'Investir' | 'Casa' | 'Impostos';
  title: string;
  summary: string;
  minutes: number;
  body: string;
  /** Atalho para a ferramenta da app que põe o artigo em prática. */
  action?: { label: string; href: '/metas' | '/casa' | '/poupar' | '/poupar?vista=comparar' | '/orcamento' };
  questions: string[];
  updated: string;
};

export const CATEGORIES: Article['category'][] = ['Começar', 'Poupar', 'Investir', 'Casa', 'Impostos'];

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
    action: { label: 'Ver a meta do fundo de emergência', href: '/metas' },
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
    action: { label: 'Simular no comparador', href: '/poupar?vista=comparar' },
    questions: ['Quanto teria daqui a 20 anos se investisse o que poupo por mês?', 'Que rentabilidade é realista esperar?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'curto-prazo',
    category: 'Poupar',
    title: 'Dinheiro para os próximos 3 anos',
    summary: 'Depósitos e Certificados de Aforro: onde pôr a entrada da casa enquanto não compras.',
    minutes: 3,
    body: `Dinheiro que vais usar em menos de 3 anos, como a entrada da casa, não deve correr riscos. Uma queda de 20% na bolsa no ano da compra pode adiar o teu plano.

**Depósitos a prazo**
- Garantidos até 100 000 € por pessoa e por banco.
- Juros tributados a 28%. Compara sempre a TANB entre bancos: as diferenças são grandes.

**Certificados de Aforro (série F)**
- Dívida do Estado, comprados nos CTT ou online no AforroNet.
- A taxa base acompanha a Euribor a 3 meses, com limite entre 0% e 2,5%. Em novembro de 2026 estava no máximo, **2,5% bruto**.
- Há prémios de permanência que aumentam a taxa com os anos.
- Só podes resgatar depois dos primeiros 3 meses.

**Contas poupança**
- Mais flexíveis, normalmente com juros mais baixos. Boas para o fundo de emergência.

Para este dinheiro, o objetivo é não perder valor, não ganhar muito.`,
    action: { label: 'Comparar produtos', href: '/poupar?vista=comparar' },
    questions: ['Depósito ou Certificados de Aforro para a entrada da casa?', 'Quanto perco para a inflação com o dinheiro parado?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'ppr',
    category: 'Poupar',
    title: 'PPR: o que é e quando compensa',
    summary: 'Benefício no IRS até 400 €, regras de resgate e como pode ajudar no crédito habitação.',
    minutes: 4,
    body: `Um PPR (Plano Poupança Reforma) é um produto pensado para a reforma, com vantagens fiscais. Pode ser um fundo, um seguro ou ter ações lá dentro: o risco depende do PPR que escolhes.

**Benefício no IRS**
Deduzes 20% do que investes no ano, até:
- **400 €** se tens até 35 anos (investindo 2 000 €);
- **350 €** entre 35 e 50 anos (1 750 €);
- **300 €** com mais de 50 anos (1 500 €).
Este benefício entra no limite global de deduções, por isso confirma se ainda tens margem.

**Resgate sem penalização**
- A partir dos 60 anos ou na reforma, com o plano há pelo menos 5 anos. Aí os ganhos pagam cerca de **8%**.
- Para pagar prestações do crédito da habitação própria permanente.
- Em desemprego de longa duração ou doença grave.

**Resgate fora destas condições**
Devolves o benefício fiscal recebido, com mais 10% por cada ano que passou, e os ganhos pagam mais imposto.

Compensa sobretudo se queres poupar para o longo prazo e aproveitar o IRS. Compara sempre os custos (comissão de gestão) e o histórico.`,
    action: { label: 'Ver PPR no comparador', href: '/poupar?vista=comparar' },
    questions: ['Vale a pena pôr 2 000 € num PPR este ano?', 'Posso usar o PPR para amortizar o crédito da casa?'],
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
    action: { label: 'Ver ETF nos mercados', href: '/poupar' },
    questions: ['VWCE ou IWDA, qual é a diferença?', 'Quanto posso perder num ETF global num ano mau?'],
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
- Escolhe um valor que caiba no teu orçamento **depois** do fundo de emergência e das metas de curto prazo.
- Automatiza a compra para o dia a seguir ao salário.
- Não pares quando o mercado cai. É aí que o método mais ajuda.
- Olha para a carteira poucas vezes por ano.

Atenção às comissões: em algumas corretoras, comprar pouco de cada vez sai caro. Confirma o custo por ordem.`,
    action: { label: 'Ver quanto sobra por mês', href: '/orcamento' },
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
    action: { label: 'Abrir os mercados', href: '/poupar' },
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
  {
    id: 'credito-habitacao',
    category: 'Casa',
    title: 'Crédito habitação sem mistérios',
    summary: 'TAN, TAEG, spread, Euribor e taxa fixa ou variável, explicados com os números da app.',
    minutes: 4,
    body: `**TAN e TAEG**
- A TAN é a taxa de juro: Euribor + spread (taxa variável) ou um valor fixo.
- A TAEG inclui também seguros, comissões e impostos. É o número certo para comparar propostas.

**Euribor e spread**
A Euribor muda com o mercado; o spread é a margem do banco e fica fixo. Uma subida de 1 ponto na Euribor pode somar mais de 100 € por mês numa prestação típica. O simulador mostra-te esse cenário.

**Fixa, mista ou variável**
- Fixa: prestação igual durante todo o prazo. Mais cara à partida, sem surpresas.
- Mista: fixa nos primeiros anos, depois variável. É a mais escolhida em Portugal.
- Variável: acompanha a Euribor, para cima e para baixo.

**Taxa de esforço**
O Banco de Portugal recomenda que as prestações de todos os créditos não passem de **50% do rendimento líquido**. Abaixo de 35% ficas com folga para imprevistos.

**Dinheiro no dia da escritura**
Além da entrada, conta com IMT, Imposto do Selo, registos, avaliação e comissões. O separador Casa soma tudo por ti.`,
    action: { label: 'Abrir o simulador', href: '/casa' },
    questions: ['Taxa fixa ou mista com a Euribor atual?', 'Qual é a prestação máxima que devia aceitar?'],
    updated: 'dezembro de 2026',
  },
  {
    id: 'casa-jovens',
    category: 'Casa',
    title: 'Comprar casa com menos de 35 anos',
    summary: 'Isenção de IMT e Imposto do Selo e garantia pública para financiar até 100%.',
    minutes: 3,
    body: `**Isenção de IMT e Imposto do Selo**
Se tens até 35 anos e é a tua primeira habitação própria e permanente:
- Até **330 539 €**: não pagas IMT nem Imposto do Selo da compra.
- Entre 330 539 € e 660 982 €: isenção parcial (pagas sobre a parte acima de 330 539 €).
- Acima disso não há isenção.
Os dois compradores têm de cumprir as condições para a isenção ser total.

**Garantia pública**
O Estado pode garantir até 15% do valor da casa, para que o banco empreste até 100%. Aplica-se a imóveis até **450 000 €** e a jovens até 35 anos na primeira casa. Nem todos os bancos aderiram e cada um avalia o teu risco.

**Atenção**
Financiar 100% significa uma prestação maior e menos margem se a casa desvalorizar. Ter uma parte de entrada continua a ser a opção mais segura.

O simulador da app aplica a isenção quando ligas a opção "Tenho até 35 anos".`,
    action: { label: 'Simular com isenção jovem', href: '/casa' },
    questions: ['Quanto poupo com a isenção na casa que estou a ver?', 'Devo pedir a garantia pública ou dar entrada?'],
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
