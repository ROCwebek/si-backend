import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { vi } from 'vitest';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: { findUserByEmail: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findUserByEmail: vi.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('accepts the right password', async () => {
    const user = { user_password: await argon2.hash('hemmelig1') };
    usersService.findUserByEmail.mockResolvedValue(user);

    expect(await service.validateUser('navn@mail.dk', 'hemmelig1')).toBe(user);
  });

  it('refuses a wrong password', async () => {
    usersService.findUserByEmail.mockResolvedValue({
      user_password: await argon2.hash('hemmelig1'),
    });

    await expect(
      service.validateUser('navn@mail.dk', 'forkert'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
