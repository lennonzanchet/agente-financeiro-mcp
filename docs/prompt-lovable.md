# Prompt para o Lovable (Etapa 1 — frontend demonstrável)

Adaptado da especificação das páginas 25–28 do *Guia prático* do desafio, com o cenário **"Rota Certa Viagens"** (assistente **Rota**), no lugar do nome desfocado do guia. Copie o bloco abaixo como **um único pedido** no Lovable, **no modo chat primeiro** (para tirar dúvidas) e só então peça a construção. Não cole chaves no chat.

> Se preferir outro cenário (loja, banco, etc.), troque marca, assistente e a frase de contexto.

````text
Crie uma aplicação web chamada "Rota Certa Viagens", com um chat para consultar contas, saldos e transações e entender gastos em linguagem simples. Será uma demonstração educacional de IA, MCP e APIs financeiras. Todos os registros bancários serão fictícios, provenientes da Plaid Sandbox. O cliente já está no app de uma agência de viagens e recebe ajuda financeira na hora da decisão de planejar uma viagem.

Contexto: a documentação da Pluggy foi consultada por MCP e a Plaid forneceu dados de teste. Os MCPs locais não estarão conectados automaticamente à aplicação web; o frontend precisará de um backend próprio para a integração.

IDENTIDADE E EXPERIÊNCIA
- Nome: Rota Certa Viagens. Assistente: Rota. Idioma: português brasileiro.
- Estilo de banco digital simples e acolhedor, verde profundo, branco e cinza claro. Monograma R, boa legibilidade, espaçamento confortável e layout responsivo (desktop e celular).
- Aplicativo focado em conversa, não uma landing page. Manter sempre a indicação "Demonstração · Dados fictícios".
- Saudação inicial: "Olá! Sou o Rota. O que você quer entender sobre suas finanças?"
- Sugestões clicáveis que enviam pedidos de verdade: Mostrar minhas contas; Consultar meus saldos; Ver minhas últimas transações; Quanto gastei com alimentação?; Resumir minhas movimentações.
- Chat com campo de mensagem fixo, botão de envio, carregamento, erros compreensíveis e histórico. Enter envia; Shift+Enter quebra a linha. Mensagem vazia não envia. As respostas podem incluir cartões, tabelas e gráficos simples, legíveis no celular.

FUNCIONALIDADES
1. Listar contas, tipos e moedas.
2. Mostrar saldo atual e disponível por conta.
3. Separar dinheiro disponível, dívidas e limites.
4. Listar transações por período e conta.
5. Mostrar as cinco transações mais recentes.
6. Resumir movimentações por categoria.
7. Responder apenas com base em dados disponíveis.
8. Iniciar nova conversa e consultar o histórico.
Não incluir pagamentos, transferências, contratação de crédito nem operações bancárias de escrita.

REGRAS DOS DADOS E DAS RESPOSTAS
- Preservar USD quando essa for a moeda recebida, com formatação "US$ 110,00". Não converter para reais sem conversão explicitamente implementada.
- Saldo devedor não é dinheiro disponível. Exibir campos ausentes como "Não informado".
- Na Plaid, valores positivos de transação são saídas e negativos são entradas. Separar transações pendentes das confirmadas nos totais. Não tratar toda transferência como consumo. Informar período e quantidade de registros analisados.
- Não inventar transações, categorias, recorrências ou conclusões. Datas e descrições devem vir dos registros. Não simular atualização em tempo real.
- Perguntas sem suporte recebem uma explicação da limitação e sugestões válidas.

ETAPA 1 — FRONTEND DEMONSTRÁVEL (entregar primeiro)
Interface funcional com dados locais fictícios, sem pedir credenciais. Identificar o modo de demonstração e a data de referência. Usar uma amostra pequena e coerente, com os cálculos feitos sobre essa mesma amostra:
- Plaid Checking: saldo US$ 110,00; disponível US$ 100,00
- Plaid Saving: saldo US$ 210,00; disponível US$ 200,00
- Plaid Credit Card: US$ 410,00 de dívida; disponível: Não informado
- Plaid Business Credit Card: US$ 5.020,00 de dívida; US$ 4.980,00 de crédito
São 4 contas de amostra: não apresente como se fossem as 14 contas e 48 transações do ensaio. Se houver respostas simuladas, deixe isso claro.

ETAPA 2 — BACKEND E INTEGRAÇÃO (somente depois, e só se eu pedir)
Separar os dados locais por uma camada de serviços substituível. Fluxo: usuário pergunta > backend interpreta a intenção > consulta a Plaid > calcula resultados > assistente explica > frontend apresenta. Endpoints: POST /accounts/get e POST /transactions/get (percorrendo todas as páginas), apenas em https://sandbox.plaid.com. Tratar PRODUCT_NOT_READY, autenticação inválida e indisponibilidade com mensagens claras e tentativas limitadas. Segredos (PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ACCESS_TOKEN) somente no backend, nunca em variáveis públicas, no navegador ou no chat. Sem webhook nesta versão. Se uma etapa exigir configuração adicional ou custo, explique antes de ativar.

CRITÉRIO DE HONESTIDADE: a primeira entrega funciona em modo demonstrativo. Não indicar "Conectado" a uma API que ainda não foi integrada.

CRITÉRIOS DE ACEITE
[ ] Marca e chat como foco. [ ] Desktop e celular utilizáveis. [ ] Envio por botão e Enter. [ ] Sugestões clicáveis e mensagens vazias impedidas. [ ] Contas, saldos e transações claros. [ ] Totais coerentes com os dados usados. [ ] Perguntas sem resposta tratadas sem inventar números. [ ] Carregamento, erro e conjunto vazio previstos. [ ] Nova conversa e histórico. [ ] Modo local diferente de integração ativa. [ ] Nenhuma credencial exposta ao navegador. [ ] Nenhuma operação bancária de escrita.

Comece pela Etapa 1. Ao entregar a prévia, explique objetivamente o que já funciona e o que falta para ativar a Etapa 2. Não publique automaticamente.
````

## Pedido de revisão (depois da primeira versão)

````text
Revise o app "Rota Certa Viagens" usando a especificação anterior. Teste o envio de mensagens, as sugestões, contas, transações, cálculos, nova conversa e histórico no desktop e no celular. Confira os valores em USD e a separação entre saldo, dívida e limite. Verifique se a interface distingue demonstração local de integração ativa. Corrija problemas encontrados e liste somente o que continua pendente. Não solicite segredos pelo chat e não publique automaticamente.
````

## Depois de gerar
1. Anote aqui o que você **ajustou** depois da primeira versão (o README do repositório precisa disso).
2. Publique (Publish) no Lovable e anote o endereço do app.
3. Exporte o código para o GitHub (integração do Lovable) para criar o repositório na sua conta.
