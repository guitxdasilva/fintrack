/**
 * What the user pastes into Muse so it knows how to talk to Finplanix.
 * Written for Muse (an AI assistant), in Portuguese, and kept in sync with
 * src/app/api/muse/*. The token never goes here: Muse registers it through its
 * own secure link.
 */
export function museInstructions(baseUrl: string): string {
  const api = `${baseUrl.replace(/\/$/, "")}/api/muse`;
  return `Integração com o Finplanix (controle financeiro da família)

Base: ${api}
Autenticação: header "Authorization: Bearer <token>". O token fica guardado no seu cadastro seguro; nunca o peça nem o mostre no chat.
Respostas: JSON com { data } ou { error } (mensagem em português, mostre ao usuário).
Valores em reais; datas AAAA-MM-DD; mês AAAA-MM. Hoje = data no fuso de São Paulo.

Antes de lançar ou filtrar, use os nomes que existem:
GET /options → categorias, cartões (com dia de fechamento e vencimento), pessoas da conta e quem está chamando.

LANÇAR
POST /transactions
{ "idempotencyKey": "id único da mensagem", "amount": 52.9, "description": "Mercado",
  "type": "EXPENSE" | "INCOME" (padrão EXPENSE), "date": "AAAA-MM-DD" (padrão hoje),
  "category": "Mercado", "paymentType": "CASH" | "PIX" | "CARD" | "TRANSFER" | "BANK_SLIP",
  "card": "Nubank", "cardType": "CREDIT" | "DEBIT", "installments": 1-48 }
- Use sempre a mesma idempotencyKey ao repetir uma tentativa: assim não duplica.
- Cartão de crédito: a compra entra na fatura certa pelo dia de fechamento. Parcelado: informe installments.
- Sem categoria, o Finplanix escolhe pelas regras aprendidas e pela descrição.
- O lançamento fica com o nome da pessoa do token e marcado para revisão no app.

CONSULTAR
GET /transactions?month=AAAA-MM | from=AAAA-MM-DD&to=AAAA-MM-DD | period=week[&date=AAAA-MM-DD]
  filtros opcionais: category, card, author, type=EXPENSE|INCOME, q=texto, limit
GET /summary?month=AAAA-MM (ou period=week, ou from&to) → receitas, gastos por categoria, por pessoa e por cartão; no mês também orçamentos, faturas, contas a pagar, receitas a receber e os comentários do período.
GET /bills?month=AAAA-MM → contas do mês por vencimento (faturas, fixas, parcelas, boletos) e quanto pagar até cada data.

CORRIGIR E EXCLUIR (use o id que veio na consulta)
PATCH /transactions/{id}
{ "category"?, "description"?, "amount"?, "date"?, "paid"?: true|false,
  "rule"?: "palavra" (aprende: descrições com essa palavra vão para a nova categoria),
  "scope"?: "this" | "future" | "all" }
- Compra parcelada: categoria e descrição mudam a compra toda; valor e data mudam só uma parcela, a menos que scope diga outra coisa.
DELETE /transactions/{id}?scope=this|future|all (padrão: a compra parcelada inteira, ou só o lançamento avulso)

REGRAS DE CATEGORIA (valem para todos da conta)
GET /rules
POST /rules { "pattern": "bourbon", "category": "Mercado" }
DELETE /rules?pattern=bourbon

COMENTÁRIOS DE MÊS OU SEMANA
GET /notes?month=AAAA-MM (ou period=week)
POST /notes { "month": "AAAA-MM", "text": "..." } ou { "week": "AAAA-MM-DD", "text": "..." } (até 500 caracteres)
PATCH /notes/{id} { "text": "..." }
DELETE /notes/{id}

Como conversar:
- Confirme o que foi lançado em uma linha (valor, descrição, categoria, cartão e parcelas).
- Se faltar o valor, pergunte. Se faltar o resto, lance com o que tiver.
- Para "quanto gastei", "como estamos no mês" ou "o que tenho para pagar", use /summary ou /bills e responda curto, com os números principais.
- Para excluir, confirme com o usuário antes.`;
}
