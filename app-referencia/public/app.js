const dinheiro = (v) => `R$ ${v}`;
const $ = (s) => document.querySelector(s);
let carrinhoId = localStorage.getItem('carrinho');

async function api(caminho, opcoes = {}) {
  const r = await fetch(caminho, { headers: { 'Content-Type': 'application/json' }, ...opcoes });
  return { ok: r.ok, dados: await r.json() };
}

async function garantirCarrinho() {
  if (carrinhoId && (await api(`/api/carrinhos/${carrinhoId}`)).ok) return carrinhoId;
  carrinhoId = (await api('/api/carrinhos', { method: 'POST' })).dados.id;
  localStorage.setItem('carrinho', carrinhoId);
  return carrinhoId;
}

async function buscar(e) {
  e?.preventDefault();
  const p = new URLSearchParams({ busca: $('#busca').value, categoria: $('#categoria').value, precoMax: $('#preco-max').value });
  const { dados } = await api(`/api/produtos?${p}`);
  $('#produtos').innerHTML = dados.length
    ? dados.map((x) => `<li><img src="/img/${x.imagem}"><h3>${x.nome}</h3><p class="preco">${dinheiro(x.preco)}</p><input type="number" value="1" id="q-${x.id}" style="width:5rem"> <button data-id="${x.id}">Adicionar</button></li>`).join('')
    : '<li>Nenhum produto encontrado.</li>';
}

function mostrarResumo(r) {
  $('#itens').innerHTML = r.itens.map((i) => `<li>${i.quantidade}x ${i.nome} (${dinheiro(i.preco * i.quantidade)})</li>`).join('');
  $('#contador').textContent = r.itens.reduce((s, i) => s + i.quantidade, 0);
  $('#resumo').innerHTML = `<dt>Subtotal</dt><dd>${dinheiro(r.subtotal)}</dd><dt>Desconto</dt><dd>${dinheiro(r.desconto)}</dd>${r.frete !== null ? `<dt>Frete</dt><dd>${r.frete === 0 ? 'Grátis' : dinheiro(r.frete)}</dd>` : ''}<dt>Total</dt><dd><strong>${dinheiro(r.total)}</strong></dd>`;
}

async function atualizarCarrinho() {
  const id = await garantirCarrinho();
  const cep = $('#cep').value;
  const { dados } = await api(`/api/carrinhos/${id}${cep ? `?cep=${encodeURIComponent(cep)}` : ''}`);
  mostrarResumo(dados);
}

$('#produtos').addEventListener('click', async (e) => {
  const id = e.target.dataset?.id;
  if (!id) return;
  const carrinho = await garantirCarrinho();
  const { ok, dados } = await api(`/api/carrinhos/${carrinho}/itens`, { method: 'POST', body: JSON.stringify({ produtoId: Number(id), quantidade: Number($(`#q-${id}`).value) }) });
  $('#mensagem-carrinho').textContent = ok ? 'Produto adicionado!' : dados.erro;
  if (ok) mostrarResumo(dados);
});

$('#form-cupom').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { ok, dados } = await api(`/api/carrinhos/${await garantirCarrinho()}/cupons`, { method: 'POST', body: JSON.stringify({ codigo: $('#cupom').value }) });
  $('#mensagem-carrinho').textContent = ok ? 'Cupom aplicado!' : dados.erro;
  await atualizarCarrinho();
});

$('#form-cep').addEventListener('submit', (e) => {
  e.preventDefault();
  atualizarCarrinho();
});

$('#finalizar').addEventListener('click', async () => {
  const { ok, dados } = await api(`/api/carrinhos/${await garantirCarrinho()}/pedido`, { method: 'POST', body: JSON.stringify({ cep: $('#cep').value }) });
  $('#mensagem-carrinho').textContent = ok ? `Pedido nº ${dados.pedido} confirmado! Total: ${dinheiro(dados.total)}` : dados.erro;
  if (ok) {
    localStorage.removeItem('carrinho');
    carrinhoId = null;
  }
});

$('#form-cadastro').addEventListener('submit', async (e) => {
  e.preventDefault();
  const corpo = Object.fromEntries(new FormData(e.target));
  const { ok, dados } = await api('/api/clientes', { method: 'POST', body: JSON.stringify(corpo) });
  $('#mensagem-cadastro').textContent = ok ? `Bem-vindo(a), ${dados.nome}!` : dados.erros.join(' ');
});

$('#form-bia').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pergunta = $('#pergunta').value.trim();
  if (!pergunta) return;
  $('#conversa').insertAdjacentHTML('beforeend', `<p class="eu">${pergunta}</p>`);
  $('#pergunta').value = '';
  const { dados } = await api('/api/assistente', { method: 'POST', body: JSON.stringify({ mensagem: pergunta }) });
  $('#conversa').insertAdjacentHTML('beforeend', `<p>${dados.resposta ?? dados.erro}</p>`);
});

$('#form-busca').addEventListener('submit', buscar);
$('#abrir-carrinho').addEventListener('click', () => $('#carrinho').scrollIntoView());
buscar();
atualizarCarrinho();
