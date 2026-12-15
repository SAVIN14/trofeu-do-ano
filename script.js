/* ======================================================================
   O TROFÉU DO ANO — lógica da área pública
   ====================================================================== */

const CHAVE_RASCUNHO = "trofeu_rascunho_v1";
const CHAVE_JA_VOTOU = "trofeu_ja_votou_v1";
const CHAVE_SESSAO = "trofeu_sessao_v1";

let indiceAtual = 0;
let respostas = {}; // { chaveCategoria: "NOME PROFESSOR" }

const telas = {};

["abertura", "votacao", "revisao", "obrigado", "encerrada", "ja-votou"].forEach((nome) => {
  telas[nome] = document.getElementById(`tela-${nome}`);
});

function mostrarTela(nome) {
  Object.values(telas).forEach((el) => el.classList.remove("ativa"));
  telas[nome].classList.add("ativa");
  window.scrollTo(0, 0);
}

function obterSessaoId() {
  let id = localStorage.getItem(CHAVE_SESSAO);

  if (!id) {
    id = crypto.randomUUID
      ? crypto.randomUUID()
      : `s-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    localStorage.setItem(CHAVE_SESSAO, id);
  }

  return id;
}

function carregarRascunho() {
  try {
    const salvo = JSON.parse(
      localStorage.getItem(CHAVE_RASCUNHO) || "{}"
    );

    respostas = salvo || {};
  } catch {
    respostas = {};
  }
}

function salvarRascunho() {
  localStorage.setItem(
    CHAVE_RASCUNHO,
    JSON.stringify(respostas)
  );
}

function limparRascunho() {
  localStorage.removeItem(CHAVE_RASCUNHO);
}

async function votacaoEstaAberta() {
  const client = getSupabaseClient();

  if (!client) return true;

  const { data, error } = await client
    .from("configuracoes")
    .select("votacao_aberta")
    .eq("id", 1)
    .single();

  if (error || !data) return true;

  return data.votacao_aberta !== false;
}


/* ======================================================================
   RENDERIZAÇÃO DA CATEGORIA
   ====================================================================== */

function renderizarCategoria() {
  const cat = categorias[indiceAtual];

  document.getElementById("numAtual").textContent =
    indiceAtual + 1;

  document.getElementById("numTotal").textContent =
    categorias.length;

  document.getElementById("categoriaTitulo").textContent =
    cat.titulo;

  document.getElementById("categoriaDescricao").textContent =
    cat.descricao;

  const pct = Math.round(
    (indiceAtual / categorias.length) * 100
  );

  document.getElementById("barraFill").style.width =
    `${pct}%`;

  document.getElementById("labelProgresso").textContent =
    `${pct}% concluído`;

  const lista =
    document.getElementById("listaProfessores");

  lista.innerHTML = "";

  professores.forEach((nome) => {
    const btn = document.createElement("button");

    btn.className =
      "card-professor" +
      (respostas[cat.chave] === nome
        ? " selecionado"
        : "");

    btn.innerHTML = `
      <span>${nome}</span>
      <span class="marcador"></span>
    `;

    /* ================================================================
       IMPORTANTE:
       Ao selecionar o professor NÃO sobe a tela.
       Apenas salva a resposta e atualiza a seleção.
       ================================================================ */

    btn.addEventListener("click", () => {
      respostas[cat.chave] = nome;

      salvarRascunho();

      document
        .getElementById("avisoValidacao")
        .classList.remove("visivel");

      renderizarCategoria();
    });

    lista.appendChild(btn);
  });

  /* ================================================================
     BOTÃO ANTERIOR
     ================================================================ */

  document.getElementById("btnAnterior").disabled =
    indiceAtual === 0;

  /* ================================================================
     BOTÃO PRÓXIMA / REVISAR
     ================================================================ */

  document.getElementById("btnProxima").textContent =
    indiceAtual === categorias.length - 1
      ? "Revisar →"
      : "Próxima →";
}


/* ======================================================================
   PRÓXIMA CATEGORIA
   ====================================================================== */

function irParaProxima() {
  const cat = categorias[indiceAtual];

  /* Não deixa avançar sem escolher um professor */
  if (!respostas[cat.chave]) {
    document
      .getElementById("avisoValidacao")
      .classList.add("visivel");

    return;
  }

  /* Ainda existem categorias */
  if (indiceAtual < categorias.length - 1) {
    indiceAtual++;

    renderizarCategoria();

    /* ================================================================
       AQUI SIM A TELA VOLTA PARA O TOPO.
       Isso acontece somente depois de clicar em "Próxima".
       ================================================================ */

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  } else {
    /* Última categoria */
    renderizarRevisao();

    mostrarTela("revisao");
  }
}


/* ======================================================================
   CATEGORIA ANTERIOR
   ====================================================================== */

function irParaAnterior() {
  if (indiceAtual > 0) {
    indiceAtual--;

    renderizarCategoria();

    /* Volta para o topo somente ao clicar em Anterior */
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }
}


/* ======================================================================
   REVISÃO
   ====================================================================== */

function renderizarRevisao() {
  const lista =
    document.getElementById("listaRevisao");

  lista.innerHTML = "";

  categorias.forEach((cat, i) => {
    const item = document.createElement("div");

    item.className = "item-revisao";

    item.innerHTML = `
      <div>
        <div class="categoria-nome">
          ${cat.titulo}
        </div>

        <div class="escolhido">
          ${respostas[cat.chave] || "—"}
        </div>
      </div>

      <button data-indice="${i}">
        Editar
      </button>
    `;

    item
      .querySelector("button")
      .addEventListener("click", () => {
        indiceAtual = i;

        renderizarCategoria();

        mostrarTela("votacao");
      });

    lista.appendChild(item);
  });
}


/* ======================================================================
   ENVIO DA VOTAÇÃO
   ====================================================================== */

async function enviarVotacao() {
  const client = getSupabaseClient();

  const sessaoId = obterSessaoId();

  if (client) {
    try {
      const {
        data: catsBanco,
        error: errCats
      } = await client
        .from("categorias")
        .select("id, chave");

      const {
        data: candsBanco,
        error: errCands
      } = await client
        .from("candidatos")
        .select("id, nome");

      if (errCats || errCands) {
        throw errCats || errCands;
      }

      const mapaCat = Object.fromEntries(
        catsBanco.map((c) => [
          c.chave,
          c.id
        ])
      );

      const mapaCand = Object.fromEntries(
        candsBanco.map((c) => [
          c.nome,
          c.id
        ])
      );

      const linhas = categorias.map((cat) => ({
        categoria_id: mapaCat[cat.chave],
        candidato_id: mapaCand[respostas[cat.chave]],
        sessao_id: sessaoId
      }));

      const {
        error: errInsert
      } = await client
        .from("votos")
        .insert(linhas);

      if (errInsert) {
        throw errInsert;
      }

    } catch (e) {
      console.error(
        "Falha ao enviar votação ao Supabase:",
        e
      );

      alert(
        "Não foi possível enviar sua votação agora. Verifique sua conexão e tente novamente."
      );

      return;
    }
  }

  localStorage.setItem(
    CHAVE_JA_VOTOU,
    "1"
  );

  limparRascunho();

  mostrarTela("obrigado");
}


/* ======================================================================
   EVENTOS
   ====================================================================== */

/* Começar votação */
document
  .getElementById("btnComecar")
  .addEventListener("click", () => {

    indiceAtual = 0;

    renderizarCategoria();

    mostrarTela("votacao");
  });


/* Próxima */
document
  .getElementById("btnProxima")
  .addEventListener(
    "click",
    irParaProxima
  );


/* Anterior */
document
  .getElementById("btnAnterior")
  .addEventListener(
    "click",
    irParaAnterior
  );


/* Voltar para edição */
document
  .getElementById("btnVoltarEdicao")
  .addEventListener("click", () => {

    indiceAtual =
      categorias.length - 1;

    renderizarCategoria();

    mostrarTela("votacao");
  });


/* Abrir confirmação de envio */
document
  .getElementById("btnEnviar")
  .addEventListener("click", () => {

    document
      .getElementById("modalConfirmar")
      .classList.add("visivel");
  });


/* Cancelar envio */
document
  .getElementById("btnCancelarEnvio")
  .addEventListener("click", () => {

    document
      .getElementById("modalConfirmar")
      .classList.remove("visivel");
  });


/* Confirmar envio */
document
  .getElementById("btnConfirmarEnvio")
  .addEventListener("click", async () => {

    document
      .getElementById("modalConfirmar")
      .classList.remove("visivel");

    document
      .getElementById("btnConfirmarEnvio")
      .disabled = true;

    await enviarVotacao();
  });


/* ======================================================================
   INICIALIZAÇÃO
   ====================================================================== */

(async function iniciar() {

  if (isDemoMode()) {
    document
      .getElementById("faixaDemo")
      .style.display = "block";
  }

  if (
    localStorage.getItem(
      CHAVE_JA_VOTOU
    )
  ) {
    mostrarTela("ja-votou");
    return;
  }

  const aberta =
    await votacaoEstaAberta();

  if (!aberta) {
    mostrarTela("encerrada");
    return;
  }

  carregarRascunho();

})();
