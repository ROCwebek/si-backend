import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailVerificationAndResetCode1797515089401 implements MigrationInterface {
    name = 'AddEmailVerificationAndResetCode1797515089401'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verification_key"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_eacef730e0830f2803180104120"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "reset_password_key"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "verification_token_hash" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_5c23807d9d24fa5a0209bc9caf6" UNIQUE ("verification_token_hash")`);
        await queryRunner.query(`ALTER TABLE "users" ADD "verification_expires_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "reset_code_hash" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "reset_code_expires_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "reset_code_attempts" smallint NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "reset_code_attempts"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "reset_code_expires_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "reset_code_hash"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verification_expires_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_5c23807d9d24fa5a0209bc9caf6"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verification_token_hash"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "reset_password_key" uuid`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_eacef730e0830f2803180104120" UNIQUE ("reset_password_key")`);
        await queryRunner.query(`ALTER TABLE "users" ADD "verification_key" uuid`);
    }

}
