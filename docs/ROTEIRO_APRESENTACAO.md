# Roteiro de apresentação — ISAC Market

Tempo sugerido: **8 a 10 minutos**. Tudo abaixo pode ser feito no modo demonstração, sem banco de dados e sem backend.

## 1. Antes de apresentar

### Opção A — modo demonstração (recomendada, funciona em qualquer lugar)

```bash
cd frontend
echo "VITE_MODO=demo" > .env.local
npm install
npm run dev
```

Abra `http://localhost:5173`. Os dados são de exemplo e ficam só no navegador. Uma faixa amarela no topo tem o botão **Restaurar dados de exemplo** para recomeçar a demonstração.

Contas (senha `isac123`):

| Conta | Papel |
|---|---|
| `cliente@exemplo.com` | Cliente com pedidos |
| `lucia@exemplo.com` | Vendedora (Doces da Lúcia) |
| `admin@isac.org` | Administração do ISAC |

### Opção B — sistema completo (frontend + backend + PostgreSQL)

Requer Docker e Node.js 24. Funciona melhor em um computador pessoal, abrindo o site em `http://localhost:5173`.

```bash
cd backend
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate          # aplica também a 002 (categorias) em bancos antigos
npm run db:seed -- --demo   # rodar de novo preenche a categoria dos produtos de exemplo
npm run dev
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Contas com senha `isac1234` (as mesmas três da tabela acima).

Em um ambiente remoto (como o GitHub Codespaces), o `APP_ORIGIN` do `backend/.env` precisa conter o endereço que aparece na barra do navegador. É possível listar mais de um, separados por vírgula:

```text
APP_ORIGIN=http://localhost:5173,https://NOME-DO-CODESPACE-5173.app.github.dev
```

Se aparecer *"Origem da requisição não permitida"*, procure no terminal do backend a linha `Origem recusada: Origin=...`. Ela mostra o endereço que chegou e os permitidos; os dois precisam ser idênticos.

## 2. Roteiro da apresentação

### 2.1 O problema e a ideia (1 min)
- Pequenos vendedores da comunidade do Cabo têm pouca visibilidade.
- O ISAC precisa de uma fonte de receita.
- Solução: uma vitrine digital **sem comissão**: quem vende fica com 100% do valor, e o ISAC é mantido por **assinaturas** (Básico e Avançado, para quem compra e para quem vende), com **gratuidade** para famílias de baixa renda.

### 2.2 Página inicial (1 min)
- Mostre o quadro: numa venda de R$ 50,00, os R$ 50,00 ficam com quem vendeu, e ao lado os planos de assinatura. Clique em **Ver planos**.
- Mostre "Chegou agora" e as lojas.

### 2.3 Compra como cliente (2 min) — `cliente@exemplo.com`
1. **Produtos**: digite na busca (ela consulta sozinha quando você para de digitar), filtre por **categoria** e ordene por **menor preço**. Role até o fim e use **Carregar mais**.
2. Abra um produto: mostre a categoria e a divisão do valor. Clique no nome da loja para abrir a **página da loja** (descrição e produtos dela).
3. Adicione itens de **lojas diferentes** ao carrinho (ele agrupa por loja).
4. **Finalizar pedido** (pede telefone com DDD para as lojas combinarem a entrega).
5. Clique em **Ver este pedido**: a página de detalhe mostra itens, status e quanto vai para cada loja e para o ISAC.
6. **Meus pedidos**: o pedido aparece como *pendente*. Mostre o cancelamento (o estoque volta).

### 2.4 Vendedora — `lucia@exemplo.com` (2 min)
- **Minha loja**: cadastro de produtos com foto, **categoria**, preço e estoque. **Ver como cliente** abre a página pública da loja.
- Aba **Vendas**: pedidos recebidos com o contato do cliente e quanto ela recebe (o valor inteiro, sem comissão). Clique no código de um pedido: no detalhe ela vê **só os itens da loja dela**, não o que o cliente comprou em outras lojas.

### 2.5 Administração — `admin@isac.org` (2 min)
- **Pedidos**: confirme o pagamento (simulado), na lista ou na página de detalhe. Nesse momento a venda passa a contar nos totais.
- **Resumo**: escolha o período (7, 30, 90 dias, 12 meses ou datas próprias) e o agrupamento. Mostre os totais (receita das assinaturas, vendido pelas lojas, comissão zero), passe o mouse no **gráfico** e mostre a tabela **por loja**. Clique em **Exportar CSV** e abra no Excel/Planilhas.
- Aba **Assinaturas**: receita mensal, assinantes e **Liberar gratuidade aprovada** (pedidos que chegaram por e-mail e foram conferidos). Pausar lojas ou produtos.

### 2.6 Engenharia (2 min)
- **GitHub Actions** (aba *Actions* do repositório): testes do backend, testes do frontend e build do frontend rodam a cada alteração.
- **Backend em camadas** (rotas, controlador, serviço, repositório), com um teste que impede a camada HTTP de executar SQL.
- **Regras críticas testadas**: dois clientes disputando a última unidade geram um só pedido; repetir o checkout não duplica o pedido; o preço fica gravado no momento da compra.
- **Senha**: em **Entrar → Esqueci minha senha** o link aparece no terminal do backend (em desenvolvimento); em **Minha conta → Alterar senha** a troca desconecta os outros aparelhos.
- **Segurança**: senha com scrypt, cookie HttpOnly, proteção de origem, limite de tentativas de login, upload de imagem conferido pelo conteúdo.

## 3. Perguntas prováveis

**O pagamento é real?** Não. É simulado de propósito: a confirmação é feita pela administração. Pagamento e repasse reais estão fora do escopo da primeira versão.

**Por que assinatura e não comissão?** Por questões jurídicas o ISAC não fica com parte das vendas. Os preços dos planos são ilustrativos e precisam ser validados com o ISAC.

**Os dados de exemplo são de verdade?** Não. São fictícios (`npm run db:seed -- --demo` só funciona em banco local).

**O que impede vender mais do que o estoque?** O checkout trava os produtos durante a compra e confere o estoque. Há um teste de concorrência para isso.

**Como o relatório conta as vendas?** Só pedidos confirmados, pela data da confirmação (fuso de Recife). Pendentes e cancelados ficam de fora.

**O que ainda falta?** Veja a seção abaixo.

## 4. Limitações conhecidas (diga com franqueza)

- O frontend foi ligado ao backend há pouco tempo; o fluxo completo está sendo validado em um ambiente remoto (Codespaces), onde o endereço do site precisa coincidir com o `APP_ORIGIN`.
- Não há confirmação de e-mail no cadastro. A recuperação de senha só envia e-mail de verdade com um servidor SMTP configurado (`SMTP_URL`); sem ele, o link aparece no terminal do backend.
- As fotos ficam em disco local; em hospedagem seria preciso armazenamento externo.
- O aplicativo iPhone (Capacitor) foi preparado, mas só roda com o Xcode instalado; confira o passo a passo no README antes de apresentá-lo.
- Os testes automatizados do frontend cobrem a camada de serviços e o cálculo de valores; as telas (componentes React) ainda não têm testes.
- As categorias são uma lista fixa (migration 002); ainda não há tela para a administração criá-las ou editá-las.
- O layout no celular ainda não foi revisado tela a tela depois das novidades.
- O backend ainda não foi publicado em hospedagem.
