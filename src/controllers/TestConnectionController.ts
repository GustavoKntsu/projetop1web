//Importar a biblioteca express
import express, {Request, Response} from "express";
//Importar a conexão com o banco de dados

//Criar uma instância do express
const router = express.Router();

//Criar a rota GET principal
router.get("/test-connection",(req: Request, res: Response)=> {
    res.status(200).json({ message: "Conexão com API estabelecida com sucesso!" });
})

//Exportar a instrução da rota

export default router;