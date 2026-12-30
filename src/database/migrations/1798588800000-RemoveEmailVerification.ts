import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveEmailVerification1798588800000 implements MigrationInterface {
    name = 'RemoveEmailVerification1798588800000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verified_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verification_expires_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_5c23807d9d24fa5a0209bc9caf6"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "verification_token_hash"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "verification_token_hash" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_5c23807d9d24fa5a0209bc9caf6" UNIQUE ("verification_token_hash")`);
        await queryRunner.query(`ALTER TABLE "users" ADD "verification_expires_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "verified_at" TIMESTAMP WITH TIME ZONE`);
    }

}
