/* ======================================================================
   O TROFÉU DO ANO — lógica do painel administrativo
   ====================================================================== */

let graficoAtual = null;
let dadosAgregados = null; // { [chaveCategoria]: [{nome, votos}], totalVotos, totalSessoes }

/* ---------- Dados demo (sem Supabase configurado) ---------- */

function gerarDadosDemo() {
  const chave = "trofeu_demo_dados_v1";
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(chave)); } catch {}
  if (salvo) return salvo;

  const resultado = {};
  let totalVotos = 0;
  categorias.forEach((cat) => {
    const participantes = [...professores].sort(() => Math.random() - 0.5).slice(0, 6);
    const votosCategoria = participantes.map((nome) => ({
      nome,
      votos: Math.floor(Math.random() * 12) + 1,
    })).sort((a, b) => b.votos - a.votos);
    resultado[cat.chave] = votosCategoria;
    totalVotos += votosCategoria.reduce((s, v) => s + v.votos, 0);
  });
  const dados = { porCategoria: resultado, totalVotos, totalSessoes: Math.max(8, Math.round(totalVotos / categorias.length)) };
  localStorage.setItem(chave, JSON.stringify(dados));
  return dados;
}

/* ---------- Carregar dados reais do Supabase ---------- */

async function carregarDadosReais() {
  const client = getSupabaseClient();
  const { data: votos, error } = await client
    .from("votos")
    .select("categoria_id, candidato_id, sessao_id, categorias(chave), candidatos(nome)");
  if (error) throw error;

  const porCategoria = {};
  const sessoes = new Set();
  categorias.forEach((cat) => (porCategoria[cat.chave] = {}));

  votos.forEach((v) => {
    sessoes.add(v.sessao_id);
    const chaveCat = v.categorias?.chave;
    const nomeCand = v.candidatos?.nome;
    if (!chaveCat || !nomeCand) return;
    porCategoria[chaveCat][nomeCand] = (porCategoria[chaveCat][nomeCand] || 0) + 1;
  });

  const porCategoriaOrdenado = {};
  Object.entries(porCategoria).forEach(([chave, mapa]) => {
    porCategoriaOrdenado[chave] = Object.entries(mapa)
      .map(([nome, votosQtd]) => ({ nome, votos: votosQtd }))
      .sort((a, b) => b.votos - a.votos);
  });

  return { porCategoria: porCategoriaOrdenado, totalVotos: votos.length, totalSessoes: sessoes.size };
}

async function carregarDados() {
  if (isDemoMode()) {
    dadosAgregados = gerarDadosDemo();
  } else {
    dadosAgregados = await carregarDadosReais();
  }
  renderizarTudo();
}

/* ---------- Renderização ---------- */

function renderizarTudo() {
  renderizarVisaoGeral();
  renderizarFiltroCategoria();
  renderizarResultadoCategoria(document.getElementById("filtroCategoria").value || categorias[0].chave);
}

function renderizarVisaoGeral() {
  const totalParticipantesEstimado = professores.length;
  document.getElementById("statVotacoes").textContent = dadosAgregados.totalSessoes;
  document.getElementById("statVotos").textContent = dadosAgregados.totalVotos;
  document.getElementById("statCategorias").textContent = categorias.length;
  const pctEstimado = Math.min(100, Math.round((dadosAgregados.totalSessoes / totalParticipantesEstimado) * 100));
  document.getElementById("statProgresso").textContent = `${pctEstimado}%`;

  document.getElementById("andamentoTexto").textContent =
    `${dadosAgregados.totalSessoes} votações registradas`;
  document.getElementById("andamentoBarra").style.width = `${pctEstimado}%`;

  const previa = document.getElementById("previaGeral");
  previa.innerHTML = "";
  categorias.forEach((cat) => {
    const ranking = dadosAgregados.porCategoria[cat.chave] || [];
    const vencedor = ranking[0];
    const card = document.createElement("div");
    card.className = "cartao-categoria-geral";
    card.innerHTML = `
      <div class="titulo">${cat.titulo}</div>
      <div class="vencedor">${vencedor ? vencedor.nome : "Sem votos ainda"}</div>
      <div class="votos">${vencedor ? `${vencedor.votos} votos` : ""}</div>
    `;
    previa.appendChild(card);
  });
}

function renderizarFiltroCategoria() {
  const select = document.getElementById("filtroCategoria");
  if (select.options.length) return;
  categorias.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat.chave;
    opt.textContent = cat.titulo;
    select.appendChild(opt);
  });
}

function renderizarResultadoCategoria(chaveCategoria) {
  const ranking = dadosAgregados.porCategoria[chaveCategoria] || [];
  const total = ranking.reduce((s, v) => s + v.votos, 0);
  const container = document.getElementById("resultadoCategoria");
  container.innerHTML = "";

  if (!ranking.length) {
    container.innerHTML = `<p class="sub">Nenhum voto registrado nesta categoria ainda.</p>`;
  }
  ranking.forEach((item, i) => {
    const pct = total ? ((item.votos / total) * 100).toFixed(1) : "0.0";
    const linha = document.createElement("div");
    linha.className = "linha-ranking" + (i === 0 ? " primeiro" : "");
    linha.innerHTML = `
      <div class="posicao">${i + 1}º</div>
      <div class="info">
        <div class="nome">${item.nome}</div>
        <div class="stats">${item.votos} votos · ${pct}%</div>
      </div>
    `;
    container.appendChild(linha);
  });

  const ctx = document.getElementById("graficoCategoria");
  if (graficoAtual) graficoAtual.destroy();
  graficoAtual = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ranking.map((r) => r.nome.split(" ").slice(0, 2).join(" ")),
      datasets: [{
        data: ranking.map((r) => r.votos),
        backgroundColor: ranking.map((_, i) => (i === 0 ? "#e4c77a" : "#5c5436")),
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#a8a9ad" }, grid: { color: "#26282e" } },
        y: { ticks: { color: "#f5f4f1", font: { size: 11 } }, grid: { display: false } },
      },
    },
  });
}

/* ---------- QR Code e link ---------- */

function renderizarCompartilhamento() {
  const url = new URL("../index.html", window.location.href).href;
  document.getElementById("campoLink").value = url;
  const container = document.getElementById("qrcodeContainer");
  container.innerHTML = "";
  const canvas = document.createElement("canvas");
  container.appendChild(canvas);
  QRCode.toCanvas(canvas, url, { width: 220, margin: 1, color: { dark: "#0e0f11", light: "#ffffff" } });
}

document.getElementById("btnCopiarLink").addEventListener("click", () => {
  const campo = document.getElementById("campoLink");
  campo.select();
  navigator.clipboard?.writeText(campo.value);
});
document.getElementById("btnCompartilhar").addEventListener("click", () => {
  const url = document.getElementById("campoLink").value;
  if (navigator.share) {
    navigator.share({ title: "O Troféu do Ano", text: "Participe da votação!", url });
  } else {
    navigator.clipboard?.writeText(url);
    alert("Link copiado! Compartilhe pelo WhatsApp ou outro aplicativo.");
  }
});

/* ---------- Exportação ---------- */

function montarLinhasExportacao() {
  const linhas = [["Categoria", "Posição", "Candidato", "Votos", "Percentual"]];
  categorias.forEach((cat) => {
    const ranking = dadosAgregados.porCategoria[cat.chave] || [];
    const total = ranking.reduce((s, v) => s + v.votos, 0);
    ranking.forEach((item, i) => {
      const pct = total ? ((item.votos / total) * 100).toFixed(1) : "0.0";
      linhas.push([cat.titulo, i + 1, item.nome, item.votos, `${pct}%`]);
    });
    if (!ranking.length) linhas.push([cat.titulo, "-", "Sem votos", 0, "0.0%"]);
  });
  return linhas;
}

document.getElementById("btnExportarCSV").addEventListener("click", () => {
  const linhas = montarLinhasExportacao();
  const csv = linhas.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "resultados-trofeu-do-ano.csv";
  a.click();
});

document.getElementById("btnExportarPDF").addEventListener("click", () => {
  const linhas = montarLinhasExportacao();
  const janela = window.open("", "_blank");
  const html = `
    <html><head><title>Resultados — O Troféu do Ano</title>
    <style>
      body{font-family:Arial,sans-serif;padding:24px;color:#111;}
      h1{margin-bottom:0;} p{color:#555;margin-top:4px;}
      table{width:100%;border-collapse:collapse;margin-top:18px;font-size:13px;}
      th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;}
      th{background:#111;color:#e4c77a;}
    </style></head><body>
    <h1>O Troféu do Ano</h1>
    <p>Resultados da votação — Organização: Professor Sávio Mendes</p>
    <table><thead><tr>${linhas[0].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>${linhas.slice(1).map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
    </body></html>`;
  janela.document.write(html);
  janela.document.close();
  janela.focus();
  janela.print();
});

/* ---------- Encerrar / reabrir votação ---------- */

async function definirStatusVotacao(aberta) {
  const client = getSupabaseClient();
  if (!client) {
    alert("Em modo demonstração esta ação não altera um banco real.");
    atualizarBadgeStatus(aberta);
    return;
  }
  const { error } = await client.from("configuracoes").upsert({ id: 1, votacao_aberta: aberta });
  if (error) { alert("Não foi possível atualizar o status."); return; }
  atualizarBadgeStatus(aberta);
}
function atualizarBadgeStatus(aberta) {
  const badge = document.getElementById("badgeStatus");
  badge.textContent = aberta ? "Aberta" : "Encerrada";
  badge.className = "badge-status " + (aberta ? "badge-aberta" : "badge-encerrada");
}
document.getElementById("btnEncerrar").addEventListener("click", () => definirStatusVotacao(false));
document.getElementById("btnReabrir").addEventListener("click", () => definirStatusVotacao(true));

/* ---------- Abas ---------- */

document.querySelectorAll(".aba").forEach((aba) => {
  aba.addEventListener("click", () => {
    document.querySelectorAll(".aba").forEach((a) => a.classList.remove("ativa"));
    document.querySelectorAll(".secao").forEach((s) => s.classList.remove("ativa"));
    aba.classList.add("ativa");
    document.getElementById(`secao-${aba.dataset.secao}`).classList.add("ativa");
    if (aba.dataset.secao === "compartilhar") renderizarCompartilhamento();
  });
});

document.getElementById("filtroCategoria").addEventListener("change", (e) => {
  renderizarResultadoCategoria(e.target.value);
});
document.getElementById("btnAtualizarResultados").addEventListener("click", carregarDados);

/* ---------- Autenticação ---------- */

async function entrarComoAdmin(email, senha) {
  const client = getSupabaseClient();
  if (!client) {
    // Modo demonstração: qualquer e-mail/senha preenchidos liberam o acesso.
    if (email && senha) return { ok: true };
    return { ok: false, mensagem: "Preencha e-mail e senha." };
  }
  const { error } = await client.auth.signInWithPassword({ email, password: senha });
  if (error) return { ok: false, mensagem: "E-mail ou senha inválidos." };
  return { ok: true };
}

document.getElementById("btnEntrar").addEventListener("click", async () => {
  const email = document.getElementById("campoEmail").value.trim();
  const senha = document.getElementById("campoSenha").value;
  const erro = document.getElementById("erroLogin");
  erro.classList.remove("visivel");

  const resultado = await entrarComoAdmin(email, senha);
  if (!resultado.ok) {
    erro.textContent = resultado.mensagem;
    erro.classList.add("visivel");
    return;
  }
  document.getElementById("telaLogin").style.display = "none";
  document.getElementById("painel").style.display = "block";
  document.getElementById("infoModo").textContent = isDemoMode()
    ? "Modo demonstração — conecte o Supabase em assets/config.js para usar dados reais."
    : "Conectado ao Supabase — exibindo dados reais da votação.";
  await carregarDados();
});

document.getElementById("btnSair").addEventListener("click", async () => {
  const client = getSupabaseClient();
  if (client) await client.auth.signOut();
  document.getElementById("painel").style.display = "none";
  document.getElementById("telaLogin").style.display = "flex";
  document.getElementById("campoSenha").value = "";
});

/* ---------- Inicialização ---------- */

(function iniciar() {
  if (isDemoMode()) {
    document.getElementById("faixaDemo").style.display = "block";
  }
})();
