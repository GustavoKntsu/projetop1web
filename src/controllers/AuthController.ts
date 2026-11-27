//Importar a biblioteca express
import express, {Request, Response} from "express";
//Importar o serviço de autenticação
import { AuthService } from "../services/AuthService";
//Importar a conexão com o banco de dados
import { AppDataSource } from "../data-source";
//Importar a entidade User
import { User } from "../entity/Users";
//Importar a biblioteca yup para validação de dados para cadastrar e editar
import * as yup from "yup";
// Importar a função verifyToken do middleware de autenticação
import crypto from "crypto";
// Importar a biblioteca nodemailer para enviar e-mails
import nodemailer from "nodemailer/lib/nodemailer";
// Importar a função verifyToken do middleware de autenticação
import { verifyToken } from "../middlewares/authMiddleware";

//Criar uma instância do express
const router = express.Router();

//Criar a rota GET principal
router.post("/", async (req: Request, res: Response)=> {
    try{
        // Extrair `email` e `senha` do corpo da requisição
        const { email, password} = req.body;

        // Verificar se `email` e `senha` foram fornecidos
        if(!email || !password){
            res.status(400).json({
                menssagem: "Email e senha são obrigatórios",
            });
            return;
             
        }

        // Criar uma instancia do serviço de autenticação
        const authService = new AuthService();

        // Chamar o método de login para validar credenciais
        const userData = await authService.login(email, password);

        res.status(200).json({
            menssagem: "Login realizado com sucesso",
            user: userData
        });
        return;

    }catch(error: any){
        res.status(401).json({
            menssagem: error.message ||"Erro ao realizar o Login",
        });
        return;
    }
})


// Criar a rota para validar o token
router.get("/validate-token", verifyToken, async(req: Request, res: Response)=> {

    res.status(200).json({
            menssagem: "Token válido!",
            userId: (req as any).user.id, 
        });
        return;


});

// Criar a rota pública para cadastrar usuário
router.post("/new-users", async(req: Request, res: Response)=> {
    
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
            menssagem: "Erro ao cadastrar usuário!",
            
        });

    }
});




router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            urlRecoverPassword: yup.string().required("O campo URL de recuperação de senha é obrigatório"),
            email: yup.string().email("E-mail inválido").required("O campo e-mail é obrigatório"),
           
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        // Verificar se já existe um usuário com o mesmo e-mail
        const user = await userRepository.findOneBy({ email: data.email });

        if(!user){
            res.status(404).json({
                menssagem: "Usuário não encontrado!",
            });
            return;
        }

        // Gerar um token seguro de 64 caracteres
        user.recoverPassword = crypto.randomBytes(32).toString("hex");

        // salvar as alterções no banco
        await userRepository.save(user);

        // Criar as variaveis com credenciais do servidor para enviar o e-mail
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        // Criar a variavel com o conteudo do e-mail
        var message_content = {
            from: process.env.EMAIL_FROM,
            to: data.email,
            subject: "Recuperar Senha",
            text: `Prezando(a) ${user.name} \n\n
            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.\n\n
            Clique ou copie o link para criar uma nova senha em nosso sistema:
            ${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}\n\n
            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.\n\n
            Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita
            o preenchimento de senhas e informações cadastrais.\n\n`, // Conteúdo do e-mail somente texto
            html: `Prezado(a) ${user.name} <br><br>
            Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.<br><br>
            Clique no link para criar uma nova senha em nosso sistema:
            <a href='${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}'>${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}</a><br><br>
            Esta mensagem foi enviada a você pela empresa ${process.env.APP}.<br><br>Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.
            Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações cadastrais.<br><br>`, // Conteúdo do e-mail com HTML
        }

        transporter.sendMail(message_content, function(err){
            if(err){
                console.log("Erro ao enviar o e-mail: ", err);
                res.status(200).json({
                    menssagem: `E-mail não enviado, tente novamente ou contate ${process.env.EMAIL_ADM}`,
                });
                return;
            }else{
                res.status(200).json({
                    menssagem: "E-mail enviado com sucesso, verifique sua caixa de entrada ou spam",
                    urlRecoverPassword: `${data.urlRecoverPassword}?email=${user.email}&key=${user.recoverPassword}`,
                    
                });
                return;
            }
        })       
    } catch (error: any) {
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

// Criar a rota para validar a chave recuperar senha
router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            recoverPassword: yup.string().required("A chave é obrigatória"),
            email: yup.string().email("E-mail inválido").required("O campo e-mail é obrigatório"),
           
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        // Verificar se já existe um usuário com o mesmo e-mail
        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if(!user){
            res.status(404).json({
                menssagem: "A chave recuperar senha é inválida!",
            });
            return;
        }

        res.status(200).json({
            menssagem: "A chave recuperar senha é válida",
            
        });
        return;

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message:error.errors,
            });
            return;
        }     
        res.status(500).json({
            menssagem: "A chave recuperar senha é inválida!",
                    
        });
        return
    }
});

// Criar a rota para atualizar a senha do usuário

router.put("/update-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;

        // Validar os dados utilizando o yup
        const schema = yup.object().shape({
            recoverPassword: yup.string().required("A chave é obrigatória"),
            email: yup.string().email("E-mail inválido").required("O campo e-mail é obrigatório"),
            password: yup.string().required("O campo senha é obrigatório").min(6, "A senha deve ter no mínimo 6 caracteres"),
           
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        // Verificar se já existe um usuário com o mesmo e-mail
        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if(!user){
            res.status(404).json({
                menssagem: "A chave recuperar senha é inválida!",
            });
            return;
        }

        // Atribuir um valor nulo para a chave de recuperação de senha
        data.recoverPassword = null;

        // Atualizar os dados do usuário
        userRepository.merge(user, data);

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        res.status(200).json({
            menssagem: "Senha atualizada com sucesso!",
            
        });
        return;

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message:error.errors,
            });
            return;
        }     
        res.status(500).json({
            menssagem: "A chave recuperar senha é inválida!",
                    
        });
        return
    }
});

//Exportar a instrução da rota

export default router;