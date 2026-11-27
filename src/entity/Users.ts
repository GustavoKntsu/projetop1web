import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, BeforeUpdate, BeforeInsert } from "typeorm"
import { Situation } from "./Situations";
// Importar a biblioteca para criptografar a senha
import bcrypt from "bcryptjs";


@Entity("users")
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    name!: string;

    @Column({unique: true})
    email!: string;
    
    @Column()
    password!: string;
    
    @Column({ unique: true, nullable: true })
    recoverPassword!: string | null;

    @ManyToOne(() => Situation, (situation) => situation.users)
    @JoinColumn({name: "situationId"})
    situation!: Situation;

    @Column({type: "timestamp", default: () => "CURRENT_TIMESTAMP"})
    createdAt!: Date;

    @Column({type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP"})
    updatedAt!: Date;

    @BeforeInsert()
    @BeforeUpdate()
    async hashPassword() : Promise<void> {
        if (this.password && !this.password.startsWith("$2a$") && !this.password.startsWith("$2b$")) {
            this.password = await bcrypt.hash(this.password, 10);
        }
    }

    // Método para comparar a senha informada pelo usuario com a senha armazenada no banco de dados
    async comparePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}