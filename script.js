/**
 * Core Database Engine - Gerencia a persistência com integridade
 */
const DB = {
    get: (key) => JSON.parse(localStorage.getItem(key)) || [],
    save: (key, data) => localStorage.setItem(key, JSON.stringify(data)),
    
    exists: (key, field, value) => {
        const data = DB.get(key);
        return data.some(item => item[field] === value);
    }
};

// Criar admin inicial se não existir
if (!DB.get('admins').length) {
    DB.save('admins', [{ usuario: 'admin', senha: '123456' }]);
}

/**
 * Utilities & Validation - Onde a mágica da validação acontece
 */
const Utils = {
    validateCNPJ: (cnpj) => {
        cnpj = cnpj.replace(/[^\d]+/g, '');
        if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
        
        let tamanho = cnpj.length - 2;
        let numeros = cnpj.substring(0, tamanho);
        let digitos = cnpj.substring(tamanho);
        let soma = 0;
        let pos = tamanho - 7;
        
        for (let i = tamanho; i >= 1; i--) {
            soma += numeros.charAt(tamanho - i) * pos--;
            if (pos < 2) pos = 9;
        }
        
        let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
        if (resultado != digitos.charAt(0)) return false;
        
        tamanho = tamanho + 1;
        numeros = cnpj.substring(0, tamanho);
        soma = 0;
        pos = tamanho - 7;
        for (let i = tamanho; i >= 1; i--) {
            soma += numeros.charAt(tamanho - i) * pos--;
            if (pos < 2) pos = 9;
        }
        resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
        return resultado == digitos.charAt(1);
    },

    applyMask: (input, maskFunc) => {
        input.addEventListener('input', e => {
            e.target.value = maskFunc(e.target.value);
        });
    },

    maskCNPJ: (v) => {
        v = v.replace(/\D/g, "");
        return v.replace(/^(\d{2})(\d)/, "$1.$2")
                .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
                .replace(/\.(\d{3})(\d)/, ".$1/$2")
                .replace(/(\d{4})(\d)/, "$1-$2")
                .substring(0, 18);
    },

    maskPhone: (v) => {
        v = v.replace(/\D/g, "");
        v = v.replace(/^(\d{2})(\d)/, "($1) $2");
        // Aplica o hífen dinamicamente antes dos últimos 4 dígitos
        v = v.replace(/(\d)(\d{4})$/, "$1-$2");
        return v.substring(0, 15);
    }
};

// Aplicando máscaras profissionais nos inputs
Utils.applyMask(document.getElementById('forn-cnpj'), Utils.maskCNPJ);
Utils.applyMask(document.getElementById('forn-tel'), Utils.maskPhone);

// Navegação simples
function showSection(id) {
    // Esconde todas as seções
    document.querySelectorAll('.content-section').forEach(s => {
        s.classList.remove('active');
    });
    
    // Remove active de todos os nav-items
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Mostra a seção selecionada
    const target = document.getElementById(id);
    if (target) {
        target.classList.add('active');
    }
    
    // Atualiza o botão ativo no menu
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(btn => {
        if (btn.getAttribute('onclick')?.includes(`'${id}'`)) {
            btn.classList.add('active');
        }
    });
    
    if(id === 'associacao') renderAssocOptions();
}

function toggleOutraCategoria() {
    const select = document.getElementById('prod-categoria');
    const input = document.getElementById('prod-outra-cat');
    input.style.display = select.value === 'Outro' ? 'block' : 'none';
}

/**
 * Feedback UI - Centraliza notificações
 */
const Notify = (elementId, message, isError = false) => {
    const el = document.getElementById(elementId);
    if (!el) return console.log(message);
    el.innerHTML = `<p class="${isError ? 'error' : 'success'}">${message}</p>`;
    if (!isError) setTimeout(() => el.innerHTML = '', 4000);
};

/**
 * Event Handlers - Refatorados para máxima clareza
 */
document.getElementById('form-fornecedor').onsubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const cnpjRaw = document.getElementById('forn-cnpj').value;

    if (!Utils.validateCNPJ(cnpjRaw)) {
        return Notify('msg-fornecedor', "CNPJ Inválido! Verifique os números.", true);
    }

    if (DB.exists('fornecedores', 'cnpj', cnpjRaw)) {
        return Notify('msg-fornecedor', "Este fornecedor já está cadastrado!", true);
    }

    const fornecedores = DB.get('fornecedores');
    const novo = Object.fromEntries(formData);
    novo.id = Date.now().toString(); // Salva como string para consistência com o HTML
    
    fornecedores.push(novo);
    DB.save('fornecedores', fornecedores);
    Notify('msg-fornecedor', "Fornecedor registrado com sucesso!");
    e.target.reset();
};

document.getElementById('form-produto').onsubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const barcode = formData.get('barcode');

    if (DB.exists('produtos', 'barcode', barcode)) {
        return Notify('msg-produto', "Código de barras já existe no sistema!", true);
    }

    const produtos = DB.get('produtos');
    const data = Object.fromEntries(formData);
    
    const novo = {
        id: Date.now().toString(),
        nome: data.nome,
        barcode: data.barcode,
        desc: data.desc,
        qtd: Number(data.qtd),
        categoria: data.categoria === 'Outro' ? data.outra_categoria : data.categoria,
        validade: data.validade
    };

    produtos.push(novo);
    DB.save('produtos', produtos);
    Notify('msg-produto', "Produto catalogado com sucesso!");
    e.target.reset();
    toggleOutraCategoria();
};

document.getElementById('form-login').onsubmit = (e) => {
    e.preventDefault();
    const usuario = document.getElementById('login-usuario').value;
    const senha = document.getElementById('login-senha').value;
    
    // Verifica se é admin no banco de dados
    const admins = DB.get('admins');
    const adminValido = admins.find(a => a.usuario === usuario && a.senha === senha);
    
    if (adminValido) {
        Notify('msg-login', "Login admin realizado com sucesso!");
        showSection('admin-panel');
    } else {
        Notify('msg-login', "Credenciais inválidas!", true);
    }
    e.target.reset();
};

document.getElementById('form-criar-admin').onsubmit = (e) => {
    e.preventDefault();
    const usuario = document.getElementById('novo-admin-usuario').value;
    const senha = document.getElementById('novo-admin-senha').value;
    
    if (!usuario || !senha) {
        return Notify('msg-criar-admin', "Preencha todos os campos!", true);
    }
    
    const admins = DB.get('admins');
    
    if (admins.some(a => a.usuario === usuario)) {
        return Notify('msg-criar-admin', "Este usuário já existe!", true);
    }
    
    admins.push({ usuario, senha });
    DB.save('admins', admins);
    Notify('msg-criar-admin', "Admin criado com sucesso!");
    e.target.reset();
};

// Funções do Painel Admin
function showFornecedoresAdmin() {
    const container = document.getElementById('lista-fornecedores-container');
    const fornecedores = DB.get('fornecedores');
    const associacoes = DB.get('associacoes');
    
    if (fornecedores.length === 0) {
        container.innerHTML = '<p>Nenhum fornecedor cadastrado.</p>';
        showSection('lista-fornecedores-admin');
        return;
    }
    
    let html = '<div class="fornecedores-list">';
    
    fornecedores.forEach(forn => {
        // Encontrar produtos associados a este fornecedor
        const produtosAssociados = associacoes
            .filter(a => a.fId === forn.id)
            .map(a => {
                const produto = DB.get('produtos').find(p => p.id === a.pId);
                return produto ? produto.nome : 'Produto removido';
            });
        
        html += `
            <div class="fornecedor-card" onclick="toggleFornecedorDetails('${forn.id}')">
                <h3>${forn.nome_empresa}</h3>
                <div id="details-${forn.id}" class="fornecedor-details" style="display:none;">
                    <p><strong>CNPJ:</strong> ${forn.cnpj}</p>
                    <p><strong>Endereço:</strong> ${forn.endereco}</p>
                    <p><strong>Telefone:</strong> ${forn.telefone}</p>
                    <p><strong>E-mail:</strong> ${forn.email}</p>
                    <p><strong>Contato:</strong> ${forn.contato_principal}</p>
                    <p><strong>Produtos vendidos:</strong> ${produtosAssociados.length > 0 ? produtosAssociados.join(', ') : 'Nenhum'}</p>
                    <button class="btn-excluir" onclick="event.stopPropagation(); excluirFornecedor('${forn.id}')">Excluir Fornecedor</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    showSection('lista-fornecedores-admin');
}

function toggleFornecedorDetails(id) {
    const details = document.getElementById(`details-${id}`);
    details.style.display = details.style.display === 'none' ? 'block' : 'none';
}

function excluirFornecedor(id) {
    if (confirm('Tem certeza que deseja excluir este fornecedor?')) {
        let fornecedores = DB.get('fornecedores');
        fornecedores = fornecedores.filter(f => f.id !== id);
        DB.save('fornecedores', fornecedores);
        
        // Remove também as associações (usando fId que é o ID do fornecedor)
        let associacoes = DB.get('associacoes');
        associacoes = associacoes.filter(a => a.fId !== id);
        DB.save('associacoes', associacoes);
        
        showFornecedoresAdmin();
    }
}

// Funções do Painel Admin - Produtos
function showProdutosAdmin() {
    const container = document.getElementById('lista-produtos-container');
    const produtos = DB.get('produtos');
    const associacoes = DB.get('associacoes');
    
    if (produtos.length === 0) {
        container.innerHTML = '<p>Nenhum produto cadastrado.</p>';
        showSection('lista-produtos-admin');
        return;
    }
    
    let html = '<div class="produtos-list">';
    
    produtos.forEach(prod => {
        // Encontrar fornecedores associados a este produto
        const fornecedoresAssociados = associacoes
            .filter(a => a.pId === prod.id)
            .map(a => {
                const fornecedor = DB.get('fornecedores').find(f => f.id === a.fId);
                return fornecedor ? fornecedor.nome_empresa : 'Fornecedor removido';
            });
        
        html += `
            <div class="produto-card" onclick="toggleProdutoDetails('${prod.id}')">
                <h3>${prod.nome}</h3>
                <div id="prod-details-${prod.id}" class="produto-details" style="display:none;">
                    <p><strong>Código de Barras:</strong> ${prod.barcode}</p>
                    <p><strong>Descrição:</strong> ${prod.desc}</p>
                    <p><strong>Quantidade:</strong> ${prod.qtd}</p>
                    <p><strong>Categoria:</strong> ${prod.categoria}</p>
                    <p><strong>Validade:</strong> ${prod.validade || 'Não definida'}</p>
                    <p><strong>Fornecedores:</strong> ${fornecedoresAssociados.length > 0 ? fornecedoresAssociados.join(', ') : 'Nenhum'}</p>
                    <button class="btn-excluir" onclick="event.stopPropagation(); excluirProduto('${prod.id}')">Excluir Produto</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    showSection('lista-produtos-admin');
}

function toggleProdutoDetails(id) {
    const details = document.getElementById(`prod-details-${id}`);
    details.style.display = details.style.display === 'none' ? 'block' : 'none';
}

function excluirProduto(id) {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
        let produtos = DB.get('produtos');
        produtos = produtos.filter(p => p.id !== id);
        DB.save('produtos', produtos);
        
        // Remove também as associações (usando pId que é o ID do produto)
        let associacoes = DB.get('associacoes');
        associacoes = associacoes.filter(a => a.pId !== id);
        DB.save('associacoes', associacoes);
        
        showProdutosAdmin();
    }
}

// Funções do Painel Admin - Gerenciar Administradores
function showGerenciarAdmins() {
    const container = document.getElementById('lista-admins-container');
    const admins = DB.get('admins');
    
    if (admins.length === 0) {
        container.innerHTML = '<p>Nenhum administrador cadastrado.</p>';
        showSection('gerenciar-admins');
        return;
    }
    
    let html = '<div class="admins-list">';
    
    admins.forEach(admin => {
        html += `
            <div class="admin-card">
                <h3>${admin.usuario}</h3>
                <p><strong>Senha:</strong> ********</p>
                <button class="btn-excluir" onclick="excluirAdmin('${admin.usuario}')">Excluir Admin</button>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    showSection('gerenciar-admins');
}

function excluirAdmin(usuario) {
    if (confirm(`Tem certeza que deseja excluir o admin "${usuario}"?`)) {
        let admins = DB.get('admins');
        admins = admins.filter(a => a.usuario !== usuario);
        DB.save('admins', admins);
        
        showGerenciarAdmins();
    }
}

function renderAssocOptions() {
    const pSelect = document.getElementById('select-produto');
    const fSelect = document.getElementById('select-fornecedor');
    const produtos = DB.get('produtos');
    const fornecedores = DB.get('fornecedores');

    pSelect.innerHTML = '<option value="">Selecione um Produto</option>' + 
        produtos.map(p => `<option value="${p.id}">${p.nome} (${p.barcode})</option>`).join('');
    
    fSelect.innerHTML = '<option value="">Selecione um Fornecedor</option>' + 
        fornecedores.map(f => `<option value="${f.id}">${f.nome}</option>`).join('');

    renderListaAssoc();
}

function associar() {
    const pId = document.getElementById('select-produto').value;
    const fId = document.getElementById('select-fornecedor').value;
    if (!pId || !fId) return Notify('msg-assoc', "Selecione ambos os campos!", true);

    const associacoes = DB.get('associacoes');
    if (associacoes.find(a => a.pId === pId && a.fId === fId)) {
        return Notify('msg-assoc', "Este vínculo já existe!", true);
    }

    associacoes.push({ id: Date.now().toString(), pId, fId });
    DB.save('associacoes', associacoes);
    Notify('msg-assoc', "Vínculo criado com sucesso!");
    renderListaAssoc();
}

function desassociar(id) {
    const associacoes = DB.get('associacoes').filter(a => a.id !== id);
    DB.save('associacoes', associacoes);
    renderListaAssoc();
}

function renderListaAssoc() {
    const lista = document.getElementById('lista-associacoes');
    const associacoes = DB.get('associacoes');
    const produtos = DB.get('produtos');
    const fornecedores = DB.get('fornecedores');

    lista.innerHTML = associacoes.map(a => {
        const p = produtos.find(prod => String(prod.id) === String(a.pId));
        const f = fornecedores.find(forn => String(forn.id) === String(a.fId));
        return (p && f) ? `<li><span><strong>${p.nome}</strong> ➔ ${f.nome}</span> <button onclick="desassociar(${a.id})">Remover</button></li>` : '';
    }).join('');
}

// Ouve atualizações vindas do componente React
window.addEventListener('productUpdated', () => {
    if (document.getElementById('associacao').style.display === 'block') {
        renderAssocOptions();
    }
});