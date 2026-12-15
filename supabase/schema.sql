-- =========================================================================
-- O TROFÉU DO ANO — schema do Supabase
-- Execute este arquivo inteiro no SQL Editor do seu projeto Supabase.
-- =========================================================================

create extension if not exists "pgcrypto";

-- ---------- Tabelas ----------

create table if not exists categorias (
  id serial primary key,
  ordem int not null,
  chave text unique not null,
  titulo text not null,
  descricao text not null
);

create table if not exists candidatos (
  id serial primary key,
  nome text unique not null
);

create table if not exists votos (
  id uuid primary key default gen_random_uuid(),
  categoria_id int not null references categorias(id),
  candidato_id int not null references candidatos(id),
  sessao_id uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists configuracoes (
  id int primary key default 1,
  votacao_aberta boolean not null default true,
  check (id = 1)
);

create index if not exists idx_votos_categoria on votos(categoria_id);
create index if not exists idx_votos_sessao on votos(sessao_id);

-- ---------- Linha única de configuração ----------

insert into configuracoes (id, votacao_aberta) values (1, true)
on conflict (id) do nothing;

-- ---------- Candidatos (27 professores) ----------

insert into candidatos (nome) values
  ('ADRIANO DE SOUSA LEAL'),
  ('AECIO BORGES BEZERRA'),
  ('ALANNA BEZERRA MOREIRA'),
  ('ANA PAULA DE BRITO MOURA ROCHA'),
  ('AUCILANE DE MOURA SILVA'),
  ('CLARICE ROSA VELOSO DE SOUSA'),
  ('CLARICE MOURA GUEDES'),
  ('CREMILSON BESERRA BORGES'),
  ('DANILO RODRIGUES CIPRIANO DE SOUSA'),
  ('EDEILMA'),
  ('ELVYS ARAUJO SILVA'),
  ('ERICK DE MOURA PITELLI'),
  ('EUNICE MOURA CARVALHO ALENCAR'),
  ('FABIANO RAIMUNDO DOS SANTOS'),
  ('FRANCISCO FILHO DA SILVA'),
  ('GENIVALDO ALVES DOS SANTOS'),
  ('ISRAEL DOS SANTOS VELOSO'),
  ('JOAO BORGES DA SILVA'),
  ('LIVIA APARECIDA PACHECO'),
  ('MARIA ELINETE DA SILVA'),
  ('RAQUEL ANGELITA DOS SANTOS'),
  ('SAMILLY DA SILVA BORGES'),
  ('SAVIO FEITOSA MENDES'),
  ('SAYNONARA MARIA ABREU BORGES'),
  ('TAYNARA DE LEMOS RODRIGUES GOMES'),
  ('WAGNER DE MOURA VITURINO'),
  ('WILLIAM DE CARVALHO VIEIRA')
on conflict (nome) do nothing;

-- ---------- Categorias (20 troféus, na ordem oficial) ----------

insert into categorias (ordem, chave, titulo, descricao) values
  (1,  'cafe_na_veia',              'Troféu Café na Veia',              'Para o professor que não vive sem café.'),
  (2,  'risada_contagiante',        'Troféu Risada Contagiante',        'Para quem ri de tudo.'),
  (3,  'voz_de_comando',            'Troféu Voz de Comando',            'Para quem consegue controlar a turma só no olhar.'),
  (4,  'relogio_quebrado',          'Troféu Relógio Quebrado',          'Para quem vive chegando em cima da hora.'),
  (5,  'enciclopedia_ambulante',    'Troféu Enciclopédia Ambulante',    'Para quem sabe responder tudo.'),
  (6,  'comediante_da_escola',      'Troféu Comediante da Escola',      'Para quem faz todo mundo rir.'),
  (7,  'coracao_de_ouro',           'Troféu Coração de Ouro',           'Para quem está sempre disposto a ajudar.'),
  (8,  'online_24_horas',           'Troféu Online 24 Horas',           'Para quem responde tudo no grupo.'),
  (9,  'lanche_compartilhado',      'Troféu Lanche Compartilhado',      'Para quem sempre aparece com alguma comida.'),
  (10, 'ator_ou_atriz_do_ano',      'Troféu Ator ou Atriz do Ano',      'Para quem faz drama por qualquer coisa.'),
  (11, 'paciencia_de_jo',           'Troféu Paciência de Jó',           'Para quem ninguém consegue tirar do sério.'),
  (12, 'radio_da_escola',           'Troféu Rádio da Escola',           'Para quem sabe de todas as novidades.'),
  (13, 'estrela_da_escola',         'Troféu Estrela da Escola',         'Para quem sempre chega chamando atenção.'),
  (14, 'planejamento_perfeito',     'Troféu Planejamento Perfeito',     'Para quem tem tudo organizado.'),
  (15, 'professor_revelacao',       'Troféu Professor Revelação',       'Para quem surpreendeu a todos neste ano.'),
  (16, 'professor_inspirador',      'Troféu Professor Inspirador',      'Para quem inspira os colegas e os alunos.'),
  (17, 'amigo_de_todos',            'Troféu Amigo de Todos',            'Para quem faz amizade com todo mundo.'),
  (18, 'criatividade_sem_limites',  'Troféu Criatividade Sem Limites',  'Para quem tem ideias para tudo.'),
  (19, 'conselheiro_oficial',       'Troféu Conselheiro Oficial',       'Para quem sempre tem um conselho.'),
  (20, 'dedicacao_sem_medidas',     'Troféu Dedicação Sem Medidas',     'Para quem veste a camisa da escola.')
on conflict (chave) do nothing;

-- =========================================================================
-- SEGURANÇA (Row Level Security)
-- =========================================================================

alter table categorias enable row level security;
alter table candidatos enable row level security;
alter table votos enable row level security;
alter table configuracoes enable row level security;

-- Qualquer pessoa (anônima) pode LER categorias, candidatos e configurações
-- — necessário para a área pública de votação funcionar sem login.
create policy "categorias_leitura_publica" on categorias for select using (true);
create policy "candidatos_leitura_publica" on candidatos for select using (true);
create policy "configuracoes_leitura_publica" on configuracoes for select using (true);

-- Qualquer pessoa pode INSERIR votos (votação anônima, sem login),
-- mas ninguém pode ler, alterar ou apagar votos sem estar autenticado.
create policy "votos_insercao_publica" on votos for insert with check (true);

-- Somente administradores autenticados (Supabase Auth) podem LER os votos
-- para montar os resultados agregados no painel /admin.
create policy "votos_leitura_admin" on votos for select using (auth.role() = 'authenticated');

-- Somente administradores autenticados podem alterar o status da votação
-- (abrir/encerrar) em /admin.
create policy "configuracoes_escrita_admin" on configuracoes
  for update using (auth.role() = 'authenticated');
create policy "configuracoes_insercao_admin" on configuracoes
  for insert with check (auth.role() = 'authenticated');

-- =========================================================================
-- Crie o usuário administrador em:
--   Supabase > Authentication > Users > Add user
-- e use esse e-mail/senha para entrar em /admin.
-- Nenhuma senha fica escrita no código JavaScript.
-- =========================================================================
