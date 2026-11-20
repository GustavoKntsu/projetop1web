//Importação do express
import express from "express";
//Importar a biblioteca para permitir conexão externa
import cors from "cors";

//Importar as variaveis de ambiente
import dotenv from "dotenv";

//Carregar as variáveis de ambiente do arquivo .env
dotenv.config();

//Criar uma instância do express
const app = express();

// Formatar as respostas JSON com indentação para facilitar a leitura
app.set("json spaces", 2);

//Criar um middleware para interpretar o corpo das requisições como JSON
app.use(express.json());

//Criar um middleware para permitir requisição externa
app.use(cors());

//Implementação dos "controlllers"
import TestConnectionController from "./controllers/TestConnectionController";
import AuthController from "./controllers/AuthController";
import SituationsController from "./controllers/SituationsController";
import UsersController from "./controllers/UsersController";
import ProductCategoriesController from "./controllers/ProductCategoriesController";
import ProductSituationsController from "./controllers/ProductSituationsController";
import ProductsController from "./controllers/ProductsController";

//Criação da rota para o controller login
app.use("/", TestConnectionController);
app.use("/", AuthController);
app.use("/", SituationsController);
app.use("/", UsersController);
app.use("/", ProductCategoriesController);
app.use("/", ProductSituationsController);
app.use("/", ProductsController);

app.listen(process.env.PORT, () => {
  console.log(`Servidor iniciado na porta ${process.env.PORT}: http://localhost:${process.env.PORT}`);
});