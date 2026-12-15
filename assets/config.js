/* ======================================================================
   CONFIG CENTRAL — "O Troféu do Ano"
   Edite aqui: título, organizador, chaves do Supabase, professores e
   categorias. Nenhum outro arquivo precisa ser tocado para isso.
   ====================================================================== */

const CONFIG = {
  titulo: "O Troféu do Ano",
  subtitulo: "Uma premiação divertida para celebrar quem faz parte da nossa escola.",
  organizador: "Professor Sávio Mendes",

  // Preencha com os dados do seu projeto Supabase (Project Settings > API).
  // Enquanto estiverem vazios, o sistema roda em MODO DEMONSTRAÇÃO
  // (dados fictícios, armazenados só no seu navegador).
  SUPABASE_URL: "https://jpgmgchigbydvwddpjnp.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_qXnA8Apu2_22ayrKDpw1uw_Gx0IsA7Q",
};

// Lista oficial dos 27 professores participantes.
const professores = [
  "ADRIANO DE SOUSA LEAL",
  "AECIO BORGES BEZERRA",
  "ALANNA BEZERRA MOREIRA",
  "ANA PAULA DE BRITO MOURA ROCHA",
  "AUCILANE DE MOURA SILVA",
  "CLARICE ROSA VELOSO DE SOUSA",
  "CLARICE MOURA GUEDES",
  "CREMILSON BESERRA BORGES",
  "DANILO RODRIGUES CIPRIANO DE SOUSA",
  "EDEILMA",
  "ELVYS ARAUJO SILVA",
  "ERICK DE MOURA PITELLI",
  "EUNICE MOURA CARVALHO ALENCAR",
  "FABIANO RAIMUNDO DOS SANTOS",
  "FRANCISCO FILHO DA SILVA",
  "GENIVALDO ALVES DOS SANTOS",
  "ISRAEL DOS SANTOS VELOSO",
  "JOAO BORGES DA SILVA",
  "LIVIA APARECIDA PACHECO",
  "MARIA ELINETE DA SILVA",
  "RAQUEL ANGELITA DOS SANTOS",
  "SAMILLY DA SILVA BORGES",
  "SAVIO FEITOSA MENDES",
  "SAYNONARA MARIA ABREU BORGES",
  "TAYNARA DE LEMOS RODRIGUES GOMES",
  "WAGNER DE MOURA VITURINO",
  "WILLIAM DE CARVALHO VIEIRA",
];

// As 20 categorias, na ordem oficial de votação.
const categorias = [
  { chave: "cafe_na_veia", titulo: "Troféu Café na Veia", descricao: "Para o professor que não vive sem café." },
  { chave: "risada_contagiante", titulo: "Troféu Risada Contagiante", descricao: "Para quem ri de tudo." },
  { chave: "voz_de_comando", titulo: "Troféu Voz de Comando", descricao: "Para quem consegue controlar a turma só no olhar." },
  { chave: "relogio_quebrado", titulo: "Troféu Relógio Quebrado", descricao: "Para quem vive chegando em cima da hora." },
  { chave: "enciclopedia_ambulante", titulo: "Troféu Enciclopédia Ambulante", descricao: "Para quem sabe responder tudo." },
  { chave: "comediante_da_escola", titulo: "Troféu Comediante da Escola", descricao: "Para quem faz todo mundo rir." },
  { chave: "coracao_de_ouro", titulo: "Troféu Coração de Ouro", descricao: "Para quem está sempre disposto a ajudar." },
  { chave: "online_24_horas", titulo: "Troféu Online 24 Horas", descricao: "Para quem responde tudo no grupo." },
  { chave: "lanche_compartilhado", titulo: "Troféu Lanche Compartilhado", descricao: "Para quem sempre aparece com alguma comida." },
  { chave: "ator_ou_atriz_do_ano", titulo: "Troféu Ator ou Atriz do Ano", descricao: "Para quem faz drama por qualquer coisa." },
  { chave: "paciencia_de_jo", titulo: "Troféu Paciência de Jó", descricao: "Para quem ninguém consegue tirar do sério." },
  { chave: "radio_da_escola", titulo: "Troféu Rádio da Escola", descricao: "Para quem sabe de todas as novidades." },
  { chave: "estrela_da_escola", titulo: "Troféu Estrela da Escola", descricao: "Para quem sempre chega chamando atenção." },
  { chave: "planejamento_perfeito", titulo: "Troféu Planejamento Perfeito", descricao: "Para quem tem tudo organizado." },
  { chave: "professor_revelacao", titulo: "Troféu Professor Revelação", descricao: "Para quem surpreendeu a todos neste ano." },
  { chave: "professor_inspirador", titulo: "Troféu Professor Inspirador", descricao: "Para quem inspira os colegas e os alunos." },
  { chave: "amigo_de_todos", titulo: "Troféu Amigo de Todos", descricao: "Para quem faz amizade com todo mundo." },
  { chave: "criatividade_sem_limites", titulo: "Troféu Criatividade Sem Limites", descricao: "Para quem tem ideias para tudo." },
  { chave: "conselheiro_oficial", titulo: "Troféu Conselheiro Oficial", descricao: "Para quem sempre tem um conselho." },
  { chave: "dedicacao_sem_medidas", titulo: "Troféu Dedicação Sem Medidas", descricao: "Para quem veste a camisa da escola." },
];

// Cliente Supabase único, compartilhado por index e admin.
// Fica null em modo demonstração (sem chaves configuradas).
let supabaseClient = null;
function getSupabaseClient() {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return null;
  if (!supabaseClient && window.supabase) {
    supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}
function isDemoMode() {
  return !getSupabaseClient();
}
