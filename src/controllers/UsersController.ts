//Importar a biblioteca express
import express, {Request, Response} from "express";
//Importar a conexão com o banco de dados
import { AppDataSource } from "../data-source";
//Importar a entidade User
import { User } from "../entity/Users";
//Importar o serviço de paginação
import { PaginationService } from "../services/PaginationService";
//Importar a biblioteca yup para validação de dados para cadastrar e editar
import * as yup from "yup";
//Importar a função Not do TypeORM para usar como restrição para ignorar o próprio ID na consulta
import {Not} from "typeorm";
// Importar a biblioteca para criptografar a senha
import bcrypt from "bcryptjs";
// Importar a função verifyToken do middleware de autenticação
import { verifyToken } from "../middlewares/authMiddleware";


// Criar uma instância do express
const router = express.Router();

// Criar a LISTA
router.get("/users", verifyToken, async(req: Request, res: Response)=> {
    try{

        //Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Receber o número da página e definir página 1 como padrão
        const page = Number(req.query.page) || 1;

        // definir o limite de registros por página
        const limit = Number(req.query.limit) || 10;

        const result = await PaginationService.paginate(userRepository, page, limit, { id: "DESC" }, { situation: true });


        // Retornar a resposta com os dados e informações da paginação
        res.status(200).json(result);
        return

    }catch(error){         
        res.status(500).json({
            menssagem: "Erro ao listar usuário",
            
        });
        return
    }
});

// Criar a VIEW do item cadastrado em usuário
router.get("/users/:id", verifyToken, async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        const userRepository = AppDataSource.getRepository(User);
        
        const user = await userRepository.findOne({ 
            relations: { situation: true },
            where :{ id: parseInt(id as string) } 
        });

        if(!user){
            res.status(404).json({
                menssagem: "Usuário não encontrado",
            });
            return;
        }

        res.status(200).json(user);
        return

    }catch(error){         
        res.status(500).json({
            menssagem: "Erro ao visualizar o usuário",
            
        });
        return
    }
});


// Cadastra o item em usuário
router.post("/users", verifyToken, async(req: Request, res: Response)=> {
    
    try{
        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            name: yup.string().required("O campo nome é obrigatório").min(3, "O nome deve ter no mínimo 3 caracteres"),
            email: yup.string().email("E-mail inválido").required("O campo e-mail é obrigatório"),
            password: yup.string().required("O campo senha é obrigatório").min(6, "A senha deve ter no mínimo 6 caracteres"),
            situation: yup.number().required("O campo situação é obrigatório"),
        });

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });
        
        const userRepository = AppDataSource.getRepository(User); 

        // Verificar se já existe um usuário com o mesmo e-mail
        const existingUser = await userRepository.findOne({ 
            where: { email: data.email } 
        });
        
        if(existingUser){
            res.status(400).json({
                menssagem: "Já existe um usuário cadastrado com este e-mail",
            });
            return;
        }

        // Criptografar a senha antes de salvar
        //data.password = await bcrypt.hash(data.password, 10);

        // Criar um novo registro 
        const newUser = userRepository.create(data);

        // Salvar o novo registro no banco de dados
        await userRepository.save(newUser);

        res.status(201).json({
            menssagem: "Usuário cadastrado com sucesso",
            situation: newUser,
        });
        
        
    }catch(error){
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message:error.errors,
            });
            return;
        }
        
        res.status(500).json({
            menssagem: "Erro ao cadastrar usuário",
            
        });

    }
});

// Fazer a EDIT da senha do usuário
router.put("/users-password/:id", verifyToken, async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            password: yup.string().required("O campo senha é obrigatório").min(6, "A senha deve ter no mínimo 6 caracteres"),
        });

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });     

        const userRepository = AppDataSource.getRepository(User);
        
        const user = await userRepository.findOneBy({ id : parseInt(id as string) });

        if(!user){
            res.status(404).json({
                menssagem: "Usuário não encontrado",
            });
            return;
        }

        // Criptografar a senha antes de salvar
        // data.password = await bcrypt.hash(data.password, 10);

        //Atualiza os dados
        userRepository.merge(user, data);

        //Salva as alterações no banco de dados
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            menssagem: "Senha do usuário atualizada com sucesso",
            user: updatedUser,
        });

    }catch(error){    
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message:error.errors,
            });
            return;
        }     
        res.status(500).json({
            menssagem: "Erro ao atualizar a senha do usuário",
            
        });
        return
    }
});

//Fazer a EDIT do item cadastrado em usuário
router.put("/users/:id", verifyToken, async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            name: yup.string().required("O campo nome é obrigatório").min(3, "O nome deve ter no mínimo 3 caracteres"),
            email: yup.string().email("E-mail inválido").required("O campo e-mail é obrigatório"),
            situation: yup.number().required("O campo situação é obrigatório"),
        });

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });     

        const userRepository = AppDataSource.getRepository(User);
        
        const user = await userRepository.findOneBy({ id : parseInt(id as string) });

        if(!user){
            res.status(404).json({
                menssagem: "Usuário não encontrado",
            });
            return;
        }

        // Verificar se já existe um usuário com o mesmo e-mail, ignorando o próprio ID
        const existingUser = await userRepository.findOne({ 
            where: { 
                email: data.email, 
                id: Not(user.id) }  //Exclui o próprio registro de busca
        });

        if(existingUser){
            res.status(400).json({
                menssagem: "Já existe um usuário cadastrado com este e-mail",
            });
            return;
        }

        //Atualiza od dados
        userRepository.merge(user, data);

        //Salva as alterações no banco de dados
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            menssagem: "Usuário atualizado com sucesso",
            situation: updatedUser,
        });

    }catch(error){    
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message:error.errors,
            });
            return;
        }     
        res.status(500).json({
            menssagem: "Erro ao atualizar o usuário",
            
        });
        return
    }
});

//Deletar o item cadastrado em usuário
router.delete("/users/:id", verifyToken, async(req: Request, res: Response)=> {
    try{

        const {id} = req.params;

        const userRepository = AppDataSource.getRepository(User);
        
        const user = await userRepository.findOneBy({ id : parseInt(id as string) });

        if(!user){
            res.status(404).json({
                menssagem: "Usuário não encontrado",
            });
            return;
        }
        //Exclui o item
        await userRepository.remove(user);
    
        res.status(200).json({
            menssagem: "Usuário excluído com sucesso",
        });

    }catch(error){         
        res.status(500).json({
            menssagem: "Erro ao excluir o usuário",
            
        });
        return
    }
});

//Exportar a instrução da rota
export default router;