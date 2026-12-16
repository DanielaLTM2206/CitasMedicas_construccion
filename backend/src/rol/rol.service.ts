import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  private async saveRol(rol: Rol): Promise<Rol> {
    try {
      return await this.rolRepository.save(rol);
    } catch (error: unknown) {
      const driverError = (error as { driverError?: { code?: string } })
        .driverError;
      if (driverError?.code === '23505') {
        throw new ConflictException('Ya existe un rol registrado con ese nombre');
      }
      throw error;
    }
  }

  async create(createRolDto: CreateRolDto): Promise<Rol> {
    const rol = this.rolRepository.create(createRolDto);
    return await this.saveRol(rol);
  }

  async findAll(): Promise<Rol[]> {
    return await this.rolRepository.find();
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) {
      throw new NotFoundException(`Rol con id ${id} no encontrado`);
    }
    return rol;
  }

  async update(id: string, updateRolDto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, updateRolDto);
    return await this.saveRol(rol);
  }

  async remove(id: string): Promise<{ message: string; id_rol: string }> {
    const rol = await this.findOne(id);
    await this.rolRepository.remove(rol);
    return {
      message: `Rol con id ${id} eliminado correctamente`,
      id_rol: id,
    };
  }
}
