// Importar o Express para definir o tipo `request` e `response`
import { Request, Response, NextFunction } from 'express';
// Importar a biblioteca JWT para verificar o token
import jwt from 'jsonwebtoken';
// Importar a biblioteca variaveis de ambiente
import dotenv from 'dotenv';
// Configurar as variáveis de ambiente
dotenv.config();

// Criar interface Request para receber o id do usuário
interface AuthRequest extends Request {
    user? : {id: number};
}

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {

    // obter o token do cabeçalho da requisição
    const authHeader = req.headers.authorization;

    // Verificar se cabeçalho contém o token
    if(!authHeader){
        res.status(401).json({
            message: "Token invalido ou expirado",
        });
        return;
    }


    // Separar o token do prefixo "Bearer"
    const [bearer, token] = authHeader.split(" ");

    // Verificar se o token foi fornecido corretamente
    if(!token || bearer.toLocaleLowerCase() !== "bearer"){
        res.status(401).json({
            message: "Token inválido",
        })
        return;
        
    }


    try {
        // verificar e decodificar o token
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {id: number};

        // Atribuir o ID do usuário autenticado à requisição para uso posterior
        req.user = { id: decoded.id };

        // Passar o controle para o próxima funçã na rota
        next();

    }catch(error){
        res.status(401).json({
            message: "Token inválido ou expirado",
        })
        return;

    }


} 
