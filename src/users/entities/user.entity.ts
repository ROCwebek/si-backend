    import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from "typeorm";
    import { ManyToOne, JoinColumn } from "typeorm";
    import { RoleEntity } from "./role.entity.js";

    @Entity('users')
    export class UserEntity{

        @ManyToOne(() => RoleEntity, { nullable: false })
        @JoinColumn({ name: "role_fk", referencedColumnName: "role_pk" })
        role: RoleEntity;

        @PrimaryColumn('uuid')
        user_pk: string

        @Column({ type: "varchar", length: 255, unique: true })
        user_email: string

        @Column({ type: "varchar", length: 20, unique: true })
        user_name: string

        @Column({ type: "varchar", length: 255 })
        user_password: string

        // SHA-256 of the token in the verification link. The token itself is
        // only in the email, so a leaked database can't be used to verify accounts.
        @Column({ type: "varchar", length: 64, nullable: true, unique: true })
        verification_token_hash: string | null;

        @Column({ type: "timestamptz", nullable: true })
        verification_expires_at: Date | null;

        // argon2 hash of the 6-digit code in the password reset email
        @Column({ type: "varchar", length: 255, nullable: true })
        reset_code_hash: string | null;

        @Column({ type: "timestamptz", nullable: true })
        reset_code_expires_at: Date | null;

        // Guesses made on the current code. It stops working after 5.
        @Column({ type: "smallint", default: 0 })
        reset_code_attempts: number;

        @CreateDateColumn({ type: "timestamptz" })
        created_at: Date;

        @Column({ type: "timestamptz", nullable: true })
        verified_at: Date | null;

        @UpdateDateColumn({ type: "timestamptz" })
        updated_at: Date;

        @DeleteDateColumn({ type: "timestamptz", nullable: true })
        deleted_at: Date | null;
    }