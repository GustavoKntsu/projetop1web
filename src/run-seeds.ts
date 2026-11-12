import { AppDataSource } from "./data-source";
import CreateSituationsSeeds from "./seeds/CreateSituationsSeeds";
import CreateUsersSeeds from "./seeds/CreateUsersSeeds";
import CreateProductCategoriesSeeds from "./seeds/CreateProductCategoriesSeeds";
import CreateProductSituationsSeeds from "./seeds/CreateProductSituationsSeeds";
import CreateProductsSeeds from "./seeds/CreateProductsSeeds";

const runSeeds = async () => {
    console.log("Conectando ao banco de dados...");

    await AppDataSource.initialize();
    console.log("Conexão com o banco de dados estabelecida com sucesso!");

    try{
        // Cria a instância das classes de seeds
        const situationsSeeds = new CreateSituationsSeeds();      
        const usersSeeds = new CreateUsersSeeds();
        const productSituationsSeeds = new CreateProductSituationsSeeds();
        const productCategoriesSeeds = new CreateProductCategoriesSeeds();
        const productsSeeds = new CreateProductsSeeds();

        //Executar as seeds
        await situationsSeeds.run(AppDataSource);       
        await usersSeeds.run(AppDataSource);        
        await productSituationsSeeds.run(AppDataSource);   
        await productCategoriesSeeds.run(AppDataSource);        
        await productsSeeds.run(AppDataSource);


    }catch(error){
        
        console.log("Ocorreu um erro ao executar as seeds:", error);

    }finally{

        await AppDataSource.destroy();
        console.log("Conexão com o banco de dados encerrada.");

    }

}

runSeeds();