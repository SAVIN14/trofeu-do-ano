# O Troféu do Ano Vai Para…

Sistema de votação para a confraternização de professores. Área pública
mobile-first para votar em 20 categorias, painel administrativo em `/admin`
com resultados em tempo real, gráficos, QR Code e exportação.

Funciona em **modo demonstração** (sem Supabase, com dados fictícios) ou em
**modo real**, conectado a um projeto Supabase.

---

## 1. Como executar localmente

Não precisa de build nem instalação. É só servir os arquivos estáticos:

```bash
npx serve .
# ou
python3 -m http.server 8080
```

Abra `http://localhost:8080` (votação) e `http://localhost:8080/admin`
(painel). Sem o Supabase configurado, o sistema já funciona em **modo
demonstração**, com uma faixa amarela avisando isso no topo da tela.

---

## 2. Como alterar os professores

Abra `assets/config.js` e edite o array `professores`. Mantenha os nomes em
maiúsculas, como estão. Depois de mudar aqui, rode novamente o script do
Supabase (seção 5) para que a tabela `candidatos` reflita a nova lista, ou
rode manualmente:

```sql
insert into candidatos (nome) values ('NOVO NOME AQUI')
on conflict (nome) do nothing;
```

## 3. Como alterar as categorias

Também em `assets/config.js`, edite o array `categorias`. Cada categoria
tem `chave` (identificador único, sem espaços), `titulo` e `descricao`. Se
adicionar ou remover categorias, repita o `insert into categorias` do
`supabase/schema.sql` para a nova lista.

---

## 4. Como criar o projeto no Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e um novo projeto.
2. Anote a **Project URL** e a **anon public key** em
   *Project Settings → API*.

## 5. Como criar as tabelas

1. Abra *SQL Editor* no painel do Supabase.
2. Cole todo o conteúdo de `supabase/schema.sql` e execute.
3. Isso cria as tabelas `categorias`, `candidatos`, `votos` e
   `configuracoes`, já populadas com os 27 professores e as 20 categorias,
   e configura as políticas de segurança (RLS).

## 6. Como configurar as variáveis

Abra `assets/config.js` e preencha:

```javascript
SUPABASE_URL: "https://SEU-PROJETO.supabase.co",
SUPABASE_ANON_KEY: "sua-anon-key-publica",
```

A `anon key` é pública por natureza (é usada no navegador do professor);
a segurança vem das políticas de RLS já criadas no schema, que impedem
leitura dos votos e alteração de configurações por quem não é
administrador autenticado.

## 7. Como configurar o administrador

Vá em *Authentication → Users → Add user* no painel do Supabase e crie um
usuário com e-mail e senha para o organizador. Esse e-mail/senha é o que
será usado para entrar em `/admin` — nenhuma senha fica escrita no código.

---

## 8. Como publicar na Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com), clique em *New Project* e importe o
   repositório.
3. Como o projeto é HTML/CSS/JS puro, não é necessário configurar comando
   de build — deixe os campos padrão e clique em *Deploy*.
4. Depois do deploy, a área pública fica em `https://seu-projeto.vercel.app`
   e o painel em `https://seu-projeto.vercel.app/admin`.

## 9. Como acessar `/admin`

Acesse a URL do site seguida de `/admin` (ex.:
`https://seu-projeto.vercel.app/admin`) e entre com o e-mail e senha
criados no passo 7.

## 10. Como compartilhar o link

No painel, aba **Compartilhar**, use o botão **Copiar** para copiar o link
da votação ou **Compartilhar** para abrir o menu de compartilhamento do
celular (WhatsApp, etc.).

## 11. Como gerar o QR Code

O QR Code é gerado automaticamente na aba **Compartilhar** do painel,
apontando para a URL pública da votação — não precisa de nenhuma ação
extra.

## 12. Como exportar os resultados

Na aba **Resultados** do painel:
- **Exportar CSV** baixa uma planilha com categoria, posição, candidato,
  votos e percentual.
- **Exportar PDF** abre a janela de impressão do navegador já formatada
  para salvar como PDF.

Nenhum dos dois inclui qualquer informação pessoal de quem votou.

---

## Sobre o anonimato e os votos duplicados

Não há login, código individual ou cadastro: o professor só acessa o link
e vota. Para reduzir votos duplicados de forma transparente, o navegador
marca localmente ("este dispositivo já votou") depois do envio, sem pedir
nenhum dado do usuário. Isso não garante matematicamente "um professor,
um voto", mas evita o caso mais comum, que é reenviar o mesmo formulário
sem querer.

O painel nunca mostra quem votou em quem — apenas totais agregados por
categoria.

## Estrutura de arquivos

```
trofeu-do-ano/
├── index.html          → área pública de votação
├── style.css
├── script.js
├── admin/
│   ├── index.html       → painel administrativo
│   ├── admin.css
│   └── admin.js
├── assets/
│   └── config.js        → título, organizador, professores, categorias, chaves do Supabase
├── supabase/
│   └── schema.sql        → tabelas, dados iniciais e políticas de segurança
└── README.md
```
