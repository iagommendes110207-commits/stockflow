type Request = any;
type Response = any;
// @ts-ignore
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

export const createFornecedor = async (req: Request, res: Response) => {
  const { nome_empresa, cnpj, endereco, telefone, email, contato_principal } = req.body;

  try {
    if (!cnpj || !nome_empresa) return res.status(400).json({ error: "Campos obrigatórios ausentes." });

    const existe = await prisma.fornecedor.findUnique({ where: { cnpj } });
    if (existe) return res.status(409).json({ error: "Fornecedor já cadastrado com este CNPJ." });

    const novo = await prisma.fornecedor.create({
      data: { nome_empresa, cnpj, endereco, telefone, email, contato_principal }
    });
    return res.status(201).json({ message: "Fornecedor criado com sucesso!", data: novo });
  } catch (error) {
    console.error("Erro ao criar fornecedor:", error);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
};
