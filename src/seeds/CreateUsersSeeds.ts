import { DataSource } from "typeorm";
import { User } from "../entity/Users";
import { Situation } from "../entity/Situations";

export default class CreateUsersSeeds {
    public async run (dataSource: DataSource): Promise<void> {
        console.log("Iniciando a seed para a tabela 'users'...");

        const usersRepository = dataSource.getRepository(User);
        const situationsRepository = dataSource.getRepository(Situation);

        const existingCount = await usersRepository.count();    
        if (existingCount > 0){
             console.log("A tabela 'users' já possui dados. Nenhuma seed será executada.");
             return; 
        }

        //Busca uma situation existente para vincular aos usuários
        const situationAtivo = await situationsRepository.findOne({ where: { id: 1 } });

        if (!situationAtivo){
            console.log("Erro: Nenhuma situatioção encontrada com ID 1. Verifique se a tabela 'situations' está populada.");
            return;
        }

        const usersData = [
            { 
                id: 1,
                name: "Gustavo", 
                email: "gustavo@teste.com", 
                password: "123456",
                situation: situationAtivo 
            },
            { 
                id: 2,
                name: "Maria", 
                email: "maria@teste.com", 
                password: "654321",
                situation: situationAtivo 
            },
            { 
                id: 3,
                name: "João", 
                email: "joao@teste.com", 
                password: "615243",
                situation: situationAtivo 
            },
        ];

        await usersRepository.save(usersData);

        console.log("Seed para a tabela 'users' cadastrada com sucesso!");


    }
}