//Importar a biblioteca express
import express, {Request, Response} from "express";
import { AppDataSource } from "../data-source";
import { Product } from "../entity/Products";
import { PaginationService } from "../services/PaginationService";
import * as yup from "yup";
import slugify from "slugify";
import { Not } from "typeorm";
//Importar a conexão com o banco de dados

//Criar uma instância do express
const router = express.Router();

//Criar a LISTAR
router.get("/products", async(req: Request, res: Response)=> {
    try{

        //Obter o repositório da entidade Product
        const productRepository = AppDataSource.getRepository(Product);

        // Receber o número da página e definir página 1 como padrão
        const page = Number(req.query.page) || 1;

        // definir o limite de registros por página
        const limit = Number(req.query.limit) || 10;

        const result = await PaginationService.paginate(productRepository, page, limit, { id: "DESC" }, { situation: true, category: true });


        // Retornar a resposta com os dados e informações da paginação
        res.status(200).json(result);
        return

    }catch(error){         
        res.status(500).json({
            mensagem: "Erro ao listar produto",
            
        });
        return
    }
});

//Criar a VIEW do item cadastrado em produto
router.get("/products/:id", async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        const productRepository = AppDataSource.getRepository(Product);
        
        const product = await productRepository.findOne({ 
            relations: { situation: true, category: true },
            where: { id: parseInt(id as string) },
        });

        if(!product){
            res.status(404).json({
                mensagem: "Produto não encontrado",
            });
            return;
        }

        res.status(200).json(product);
        return

    }catch(error){         
        res.status(500).json({
            mensagem: "Erro ao visualizar o produto",
            
        });
        return
    }
});


//Cadastra o item em produto
router.post("/products", async(req: Request, res: Response)=> {
    
    try{
        var data = req.body;

        const schema = yup.object().shape({
            name: yup
                .string()
                .required("O campo nome é obrigatório")
                .min(3, "O nome deve ter no mínimo 3 caracteres")
                .max(255, "O nome deve ter no máximo 255 caracteres"),
            slug: yup
                .string()
                .required("O campo slug é obrigatório")
                .min(3, "O slug deve ter no mínimo 3 caracteres")
                .max(255, "O slug deve ter no máximo 255 caracteres"),
            description: yup
                .string()
                .required("O campo descrição é obrigatório")
                .min(10, "A descrição deve ter no mínimo 10 caracteres"),
            price: yup
                .number()
                .typeError("O campo preço deve ser um número")
                .required("O campo preço é obrigatório")
                .positive("O preço deve ser um número positivo")
                .test(
                    "is-decimal",
                    "O preço deve ter no máximo duas casas decimais",
                    (value) => /^\d+(\.\d{1,2})?$/.test(value?.toString() || "")
                ),
            situation: yup
                .number()
                .typeError("O campo situação deve ser um número")
                .required("O campo situação é obrigatório")
                .integer("O campo situação deve ser um número inteiro")
                .positive("O campo situação deve ser um número positivo"),
            category: yup
                .number()
                .typeError("O campo categoria deve ser um número")
                .required("O campo categoria é obrigatório")
                .integer("O campo categoria deve ser um número inteiro")
                .positive("O campo categoria deve ser um número positivo"),
        })

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });

        //  Gerar o slug a partir do nome do produto
        data.slug = slugify(data.name, { lower: true, strict: true });
     
        const productRepository = AppDataSource.getRepository(Product); 

        const existingProduct = await productRepository.findOne({ 
            where: { slug: data.slug } });
        
        if (existingProduct) {
            res.status(400).json({
                mensagem: "Já existe um produto com esse slug",
            });
            return;
        }

        const newProduct = productRepository.create(data);

        await productRepository.save(newProduct);

        res.status(201).json({
            mensagem: "Produto cadastrado com sucesso",
            product: newProduct,
        });
        
        
    }catch(error){
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                erros: error.errors,
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao cadastrar produto",
            
        });


    }
});

//Fazer a EDIT do item cadastrado em produto
router.put("/products/:id", async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        const data = req.body;

        const schema = yup.object().shape({
            name: yup
                .string()
                .required("O campo nome é obrigatório")
                .min(3, "O campo nome deve ter no mínimo 3 caracteres")
                .max(100, "O campo nome deve ter no máximo 100 caracteres"),
            description: yup
                .string()
                .required("O campo descrição é obrigatório")
                .min(10, "O campo descrição deve ter no mínimo 10 caracteres")
                .max(500, "O campo descrição deve ter no máximo 500 caracteres"),
            price: yup
                .number()
                .typeError("O campo preço deve ser um número")
                .required("O campo preço é obrigatório")
                .positive("O campo preço deve ser um número positivo")
                .test(
                    "is-decimal",
                    "O campo preço deve ser um número decimal com até 2 casas decimais",
                    (value) => /^\d+(\.\d{1,2})?$/.test(value?.toString() || "")
                ),
            situation: yup
                .number()
                .typeError("O campo situação deve ser um número")
                .required("O campo situação é obrigatório")
                .integer("O campo situação deve ser um número inteiro")
                .positive("O campo situação deve ser um número positivo"),
            category: yup
                .number()
                .typeError("O campo categoria deve ser um número")
                .required("O campo categoria é obrigatório")
                .integer("O campo categoria deve ser um número inteiro")
                .positive("O campo categoria deve ser um número positivo"),
        })

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });

        const productRepository = AppDataSource.getRepository(Product);
        
        const product = await productRepository.findOneBy({ id : parseInt(id as string) });
        
        if(!product){
            res.status(404).json({
                mensagem: "Produto não encontrado",
            });
            return;
        }
        
        //  Gerar o slug a partir do nome do produto
        data.slug = slugify(data.name, { lower: true, strict: true });

        const existingProduct = await productRepository.findOne({
            where: { 
                slug: data.slug, 
                id: Not(parseInt(id as string)) // Excluir o próprio registro de busca
            },
        });
        if (existingProduct) {
            res.status(400).json({
                mensagem: "Já existe um produto com esse slug",
            });
            return;
        }

        //Atualiza od dados
        productRepository.merge(product, data);

        //Salva as alterações no banco de dados
        const updatedProduct = await productRepository.save(product);

        res.status(200).json({
            mensagem: "Produto atualizado com sucesso",
            product: updatedProduct,
        });

    }catch(error){         
        res.status(500).json({
            mensagem: "Erro ao atualizar o produto",
            
        });
        return
    }
});

//Deletar o item cadastrado em produto
router.delete("/products/:id", async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        const productRepository = AppDataSource.getRepository(Product);
        
        const product = await productRepository.findOneBy({ id : parseInt(id as string) });

        if(!product){
            res.status(404).json({
                mensagem: "Produto não encontrado",
            });
            return;
        }
        //Exclui o item
        await productRepository.remove(product);
    
        res.status(200).json({
            mensagem: "Produto excluído com sucesso",
        });

    }catch(error){         
        res.status(500).json({
            mensagem: "Erro ao atualizar o produto",
            
        });
        return
    }
});

//Exportar a instrução da rota

export default router;