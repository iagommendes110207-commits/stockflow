/** @jsxImportSource react */
import { useState, ChangeEvent, FormEvent, useEffect, useRef } from 'react';

interface Product {
  id: string;
  nome: string;
  barcode: string;
  desc: string;
  qtd: number;
  categoria: string;
  validade?: string;
}

type FormErrors = Partial<Record<keyof ProductFormData, string>>;

interface ProductFormData {
  nome: string;
  barcode: string;
  desc: string;
  qtd: string | number;
  categoria: string;
  outra_categoria: string;
  validade: string;
}

export const FormProduto = () => {
  // Definimos um estado inicial que aceita strings para os inputs, 
  // mas tratamos os tipos na hora de salvar.
  const initialFormState = (): ProductFormData => ({
    nome: '',
    barcode: '',
    desc: '',
    qtd: '',
    categoria: 'Eletrônicos',
    outra_categoria: '',
    validade: ''
  });

  const [formData, setFormData] = useState(initialFormState());
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Limpa o timeout ao desmontar o componente para evitar vazamento de memória
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const getStoredProducts = (): Product[] => {
    try {
      return JSON.parse(localStorage.getItem('produtos') || '[]');
    } catch (e) {
      console.error("Erro ao ler banco de dados local", e);
      return [];
    }
  };

  const validate = (produtos: Product[]): boolean => {
    const newErrors: FormErrors = {};
    
    if (!formData.nome.trim()) newErrors.nome = "O nome do produto é obrigatório.";
    if (!formData.barcode.trim()) newErrors.barcode = "O código de barras é obrigatório.";
    if (!formData.desc.trim()) newErrors.desc = "A descrição é obrigatória.";

    const qtdNum = Number(formData.qtd);
    if (formData.qtd === "" || isNaN(qtdNum) || qtdNum < 0) {
      newErrors.qtd = "Insira uma quantidade válida.";
    }

    if (formData.categoria === 'Outro' && !formData.outra_categoria.trim()) {
      newErrors.outra_categoria = 'Por favor, especifique a categoria.';
    }

    // Validação de unicidade
    if (produtos.some((p) => p.barcode === formData.barcode)) {
      newErrors.barcode = 'Este código de barras já está cadastrado.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const name = e.target.name as keyof ProductFormData;
    const value = e.target.value;

    setFormData((prev: ProductFormData) => ({ ...prev, [name]: value }));
    
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[name];
      return newErrors;
    });
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const produtos = getStoredProducts();

    if (!validate(produtos)) return;

    const categoriaFinal = formData.categoria === 'Outro' ? formData.outra_categoria : formData.categoria;

    const novo: Product = {
      id: Date.now().toString(),
      nome: formData.nome,
      barcode: formData.barcode,
      desc: formData.desc,
      qtd: Number(formData.qtd),
      categoria: categoriaFinal,
      validade: formData.validade || undefined
    };

    const novosProdutos = [...produtos, novo];
    localStorage.setItem('produtos', JSON.stringify(novosProdutos));
    
    // Dispara um evento para o script.js atualizar as associações sem dar refresh
    window.dispatchEvent(new CustomEvent('productUpdated'));

    setStatus({ type: 'success', message: 'Produto cadastrado com sucesso!' });
    setFormData(initialFormState());
    
    // Limpa a mensagem de sucesso após 4 segundos
    timeoutRef.current = setTimeout(() => setStatus(null), 4000);
  };

  return (
    /* Removi os estilos fixos e corrigi o ID para bater com a navegação do index.html */
    <section id="produtos">
      <h2>📦 Cadastro de Produto</h2>
      
      <form onSubmit={handleSave} noValidate>
        <div className="form-group">
          <label htmlFor="nome">Nome do Produto</label>
          <input 
            id="nome" type="text" name="nome" placeholder="Nome do Produto" 
            value={formData.nome} onChange={handleChange}
            className={errors.nome ? 'input-error' : ''}
          />
          {errors.nome && <span className="error-text">{errors.nome}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="barcode">Código de Barras</label>
          <input 
            id="barcode" type="text" name="barcode" placeholder="Código de Barras" 
            value={formData.barcode} onChange={handleChange}
            className={errors.barcode ? 'input-error' : ''}
          />
          {errors.barcode && <span className="error-text">{errors.barcode}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="desc">Descrição Detalhada</label>
          <textarea 
            id="desc" name="desc" placeholder="Descrição detalhada" 
            value={formData.desc} onChange={handleChange}
            className={errors.desc ? 'input-error' : ''}
            rows={3}
          ></textarea>
          {errors.desc && <span className="error-text">{errors.desc}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="qtd">Quantidade em Estoque</label>
          <input 
            id="qtd" type="number" name="qtd" placeholder="Quantidade inicial" 
            value={formData.qtd} onChange={handleChange}
            className={errors.qtd ? 'input-error' : ''}
            min="0"
          />
          {errors.qtd && <span className="error-text">{errors.qtd}</span>}
        </div>
        
        <div className="form-group">
          <label htmlFor="categoria">Categoria</label>
          <select id="categoria" name="categoria" value={formData.categoria} onChange={handleChange}>
            <option value="Eletrônicos">Eletrônicos</option>
            <option value="Alimentos">Alimentos</option>
            <option value="Vestuário">Vestuário</option>
            <option value="Outro">Outro</option>
          </select>
        </div>

        {formData.categoria === 'Outro' && (
          <div className="form-group">
            <label htmlFor="outra_categoria">Especifique a Categoria</label>
            <input 
              id="outra_categoria" type="text" name="outra_categoria" placeholder="Qual a categoria?" 
              value={formData.outra_categoria} onChange={handleChange}
              className={errors.outra_categoria ? 'input-error' : ''}
            />
            {errors.outra_categoria && <span className="error-text">{errors.outra_categoria}</span>}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="validade">Data de Validade (Opcional)</label>
          <input id="validade" type="date" name="validade" value={formData.validade} onChange={handleChange} />
        </div>
        
        <button type="submit">Cadastrar Produto</button>
      </form>

      {status && <div className={status.type === 'success' ? 'success' : 'error'}>{status.message}</div>}
    </section>
  );
};
