import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';

@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) { }

  private async savePersona(persona: Persona): Promise<Persona> {
    try {
      return await this.personaRepository.save(persona);
    } catch (error: unknown) {
      const driverError = (error as { driverError?: { code?: string } })
        .driverError;
      if (driverError?.code === '23505') {
        throw new ConflictException(
          'Ya existe una persona registrada con esa identificación',
        );
      }
      throw error;
    }
  }

  async create(createPersonaDto: CreatePersonaDto): Promise<Persona> {
    const persona = this.personaRepository.create(createPersonaDto);
    return await this.savePersona(persona);
  }

  async findAll(): Promise<Persona[]> {
    return await this.personaRepository.find();
  }

  async findOne(id: string): Promise<Persona> {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    return persona;
  }

  async update(
    id: string,
    updatePersonaDto: UpdatePersonaDto,
  ): Promise<Persona> {
    const persona = await this.findOne(id);
    // DEFECTO 3 CONTROLADO: se omite Object.assign(persona, updatePersonaDto)
    // Object.assign(persona, updatePersonaDto);
    Object.assign(persona, updatePersonaDto);
    return await this.savePersona(persona);
  }

  async remove(id: string): Promise<{ message: string; id_persona: string }> {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
    return {
      message: `Persona con id ${id} eliminada correctamente`,
      id_persona: id,
    };
  }
}
