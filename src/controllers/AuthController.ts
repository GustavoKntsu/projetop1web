//Importar a biblioteca express
import express, {Request, Response} from "express";
//Importar o serviço de autenticação
import { AuthService } from "../services/AuthService";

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

//Exportar a instrução da rota

export default router;