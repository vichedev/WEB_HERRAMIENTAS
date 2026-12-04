import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { rejectNulls } from '../common/validation.js';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto.js';
import { User } from './user.entity.js';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  findAll(): Promise<User[]> {
    return this.repo.find({ order: { createdAt: 'ASC', id: 'ASC' } });
  }

  findById(id: number): Promise<User | null> {
    if (!Number.isInteger(id)) return Promise.resolve(null);
    return this.repo.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOneBy({ email: email.trim().toLowerCase() });
  }

  /** Incluye passwordHash (solo para login). */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return !!user.passwordHash && bcrypt.compare(password, user.passwordHash);
  }

  async create(dto: CreateUserDto): Promise<User> {
    await this.ensureEmailFree(dto.email);
    const user = this.repo.create({
      email: dto.email,
      name: dto.name,
      role: dto.role,
      passwordHash: await this.hashPassword(dto.password),
    });
    const saved = await this.repo.save(user);
    return (await this.findById(saved.id))!;
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    rejectNulls(dto, ['email', 'name', 'password', 'role']);
    const user = await this.getOrFail(id);
    if (dto.email !== undefined && dto.email !== user.email) {
      await this.ensureEmailFree(dto.email, id);
      user.email = dto.email;
    }
    if (dto.name !== undefined) user.name = dto.name;
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.password !== undefined) {
      user.passwordHash = await this.hashPassword(dto.password);
    }
    await this.repo.save(user);
    return (await this.findById(id))!;
  }

  async remove(id: number, currentUserId: number): Promise<void> {
    if (id === currentUserId) {
      throw new BadRequestException('No puedes eliminar tu propio usuario');
    }
    const user = await this.getOrFail(id);
    await this.repo.remove(user);
  }

  async getOrFail(id: number): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  private async ensureEmailFree(
    email: string,
    exceptId?: number,
  ): Promise<void> {
    const existing = await this.findByEmail(email);
    if (existing && existing.id !== exceptId) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }
  }

  /** Crea el admin inicial si no existe. Nunca sobrescribe su contraseña. */
  countAdmins(): Promise<number> {
    return this.repo.count({ where: { role: 'admin' } });
  }

  /** Crea el administrador o, si el correo ya existe, le asigna rol admin y nueva contraseña. */
  async upsertAdmin(
    email: string,
    password: string,
    name: string,
  ): Promise<'created' | 'updated'> {
    const existing = await this.findByEmail(email);
    const passwordHash = await this.hashPassword(password);
    if (existing) {
      await this.repo.update(existing.id, { name, role: 'admin', passwordHash });
      return 'updated';
    }
    await this.repo.save(
      this.repo.create({ email, name, role: 'admin', passwordHash }),
    );
    return 'created';
  }

  async ensureAdmin(
    email: string,
    password: string,
    name: string,
  ): Promise<boolean> {
    if (await this.findByEmail(email)) return false;
    await this.repo.save(
      this.repo.create({
        email,
        name,
        role: 'admin',
        passwordHash: await this.hashPassword(password),
      }),
    );
    return true;
  }
}
