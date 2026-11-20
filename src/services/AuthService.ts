// Importar o banco de dados
import { compare } from "bcryptjs";
import {AppDataSource} from "../data-source";
import { User } from "../entity/Users";
import jwt from "jsonwebtoken";
//Importar as variaveis de ambiente
import dotenv from "dotenv";
//Carregar as variáveis de ambiente do arquivo .env
dotenv.config();


// Classe responsável pela autenticação do usuário
export class AuthService {

    private userRepository = AppDataSource.getRepository(User);

    // Método para autenticar um usuário com email e senha

    async login (email: string, password: string): Promise<{id: number; name: string; email: string; token:string}> {

        // Buscar o usuario no banco de dados pelo email informado
        const user = await this.userRepository.findOne({where: {email}});
        
        // Se o usuário não for encontrado, lançar um erro
        if(!user) {
            throw new Error("Usuário ou senha inválidos");
        }
        
        // Verificar se a senha informada é correspondente a senha armazenada no banco
        const isPasswordValid = await user.comparePassword(password);
        if(!isPasswordValid) {
            throw new Error("Usuário ou senha inválidos");
        }

        // Gerar um token JWt para usuario autenticado
        // O token inclui o ID do usuario e expira em 7 dias
        const token = jwt.sign({id: user.id}, process.env.JWT_SECRET as string, {expiresIn: "7d"});

        // Retornar os dados do usuario autenticado junto com o token gerado
        return {id: user.id, name: user.name, email: user.email, token};
        
    }

}