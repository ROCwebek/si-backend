import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service.js';
import { UserEntity } from './entities/user.entity.js';
import { RoleEntity } from './entities/role.entity.js';
import { EmailVerificationService } from './email-verification.service.js';
import * as argon2 from 'argon2';
import { vi } from 'vitest';

describe('UsersService', () => {
  let service: UsersService;
  const userRepository = {
    findOne: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: userRepository,
        },
        {
          provide: getRepositoryToken(RoleEntity),
          useValue: {},
        },
        {
          provide: EmailVerificationService,
          useValue: {
            sendVerification: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('deleteOwnAccount', () => {
    beforeEach(async () => {
      userRepository.findOne.mockResolvedValue({
        user_pk: 'user-1',
        user_password: await argon2.hash('password'),
      });
      userRepository.delete.mockResolvedValue({ affected: 1 });
    });

    it('deletes the account when the password is right', async () => {
      await service.deleteOwnAccount('user-1', 'password');

      expect(userRepository.delete).toHaveBeenCalledWith({ user_pk: 'user-1' });
    });

    it('answers 403 and keeps the account when the password is wrong', async () => {
      await expect(
        service.deleteOwnAccount('user-1', 'forkert'),
      ).rejects.toMatchObject({ status: 403 });

      expect(userRepository.delete).not.toHaveBeenCalled();
    });
  });
});
